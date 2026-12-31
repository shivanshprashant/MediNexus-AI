import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  HospitalAdminTab,
  DetailedHospital,
  DepartmentItem,
  DepartmentBedType,
  DepartmentDoctor,
  HospitalEmergencyRequest,
  HospitalActivityLog,
  NotificationItem,
  EmergencyRequestStatus,
  AmbulanceVehicle,
} from './types';
import {
  INITIAL_DETAILED_HOSPITAL,
  calculateHospitalSummary,
  getStoredToken,
  getStoredAdminName,
  getStoredHospitalId,
  clearAuth,
  storeAuth,
  fetchHospitalDetail,
  fetchEmergencyRequests,
  fetchHospitalAmbulances,
  createHospitalAmbulance,
  updateHospitalAmbulanceStatus,
  fetchActivityLogs,
  fetchNotifications,
  updateEmergencyStatus,
  updateBedOccupancy,
  updateDoctorAvailability,
  addDepartment,
  addBedToDepartment,
  markNotificationRead,
  subscribeToHospitalSSE,
  loginHospitalAdmin,
  registerHospital,
} from './services/hospitalAdminService';

// Admin Components
import { HospitalAdminLogin } from './components/admin/HospitalAdminLogin';
import { HospitalOnboardingWizard } from './components/admin/onboarding/HospitalOnboardingWizard';
import { HospitalAdminHeader } from './components/admin/HospitalAdminHeader';
import { HospitalAdminNav } from './components/admin/HospitalAdminNav';
import { HospitalAdminSidebar } from './components/admin/HospitalAdminSidebar';
import { AdminDashboardOverview } from './components/admin/AdminDashboardOverview';
import { DepartmentsView } from './components/admin/DepartmentsView';
import { DepartmentDetailModal } from './components/admin/DepartmentDetailModal';
import { EmergencyRequestsView } from './components/admin/EmergencyRequestsView';
import { EmergencyRequestDetailModal } from './components/admin/EmergencyRequestDetailModal';
import { AmbulanceManagementView } from './components/admin/AmbulanceManagementView';
import { BedManagementView } from './components/admin/BedManagementView';
import { DoctorStaffView } from './components/admin/DoctorStaffView';
import { HospitalNotificationsView } from './components/admin/HospitalNotificationsView';
import { HospitalProfileView } from './components/admin/HospitalProfileView';

export default function App() {
  // ─── Screen / Auth State ───────────────────────────────────────────────────
  const [currentScreen, setCurrentScreen] = useState<'dashboard' | 'login' | 'onboarding'>('login');
  const [adminTab, setAdminTab] = useState<HospitalAdminTab>('dashboard');
  const [isLoadingData, setIsLoadingData] = useState(false);

  // ─── Hospital Data State ───────────────────────────────────────────────────
  const [detailedHospital, setDetailedHospital] = useState<DetailedHospital>(INITIAL_DETAILED_HOSPITAL);
  const [adminEmergencyRequests, setAdminEmergencyRequests] = useState<HospitalEmergencyRequest[]>([]);
  const [adminAmbulances, setAdminAmbulances] = useState<AmbulanceVehicle[]>([]);
  const [adminActivities, setAdminActivities] = useState<HospitalActivityLog[]>([]);
  const [adminNotifications, setAdminNotifications] = useState<NotificationItem[]>([]);

  // ─── UI State ──────────────────────────────────────────────────────────────
  const [selectedAdminRequest, setSelectedAdminRequest] = useState<HospitalEmergencyRequest | null>(null);
  const [selectedDepartmentDetail, setSelectedDepartmentDetail] = useState<DepartmentItem | null>(null);
  const [isMobileAdminSidebarOpen, setIsMobileAdminSidebarOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // SSE reference for cleanup
  const sseRef = useRef<EventSource | null>(null);

  // ─── Toast helper ──────────────────────────────────────────────────────────
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage((prev) => (prev === msg ? null : prev)), 3200);
  }, []);

  // ─── Load all hospital data from backend ──────────────────────────────────
  const loadAllData = useCallback(async (token: string, hospitalId: string) => {
    setIsLoadingData(true);
    try {
      // Fetch in parallel for speed
      const [hospital, emergencies, ambulances, logs, notifications] = await Promise.allSettled([
        fetchHospitalDetail(token),
        fetchEmergencyRequests(token, hospitalId),
        fetchHospitalAmbulances(token),
        fetchActivityLogs(token),
        fetchNotifications(token, hospitalId),
      ]);

      if (hospital.status === 'fulfilled') {
        setDetailedHospital(hospital.value);
      }
      if (emergencies.status === 'fulfilled') {
        setAdminEmergencyRequests(emergencies.value);
      }
      if (ambulances.status === 'fulfilled') {
        setAdminAmbulances(ambulances.value);
      }
      if (logs.status === 'fulfilled') {
        setAdminActivities(logs.value);
      }
      if (notifications.status === 'fulfilled') {
        setAdminNotifications(notifications.value);
      }
    } catch (err) {
      console.error('Failed to load hospital data:', err);
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  // ─── SSE Setup ─────────────────────────────────────────────────────────────
  const setupSSE = useCallback((hospitalId: string, token: string) => {
    // Close any existing connection
    if (sseRef.current) {
      sseRef.current.close();
    }

    const source = subscribeToHospitalSSE(hospitalId, (eventType, data) => {
      const payload = data as Record<string, unknown>;

      if (eventType === 'EMERGENCY_SOS' || eventType === 'new_emergency' || eventType === 'NEW_EMERGENCY') {
        // New emergency arrived — add to list and show notification
        const newReq = payload as unknown as HospitalEmergencyRequest;
        try {
          const d = new Date(newReq.requestTime);
          if (!isNaN(d.getTime())) {
            newReq.requestTime = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            newReq.timestamp = `Today, ${newReq.requestTime}`;
          }
        } catch { /* ignore */ }
        
        setAdminEmergencyRequests((prev) => {
          // Avoid duplicates
          if (prev.find((r) => r.id === newReq.id)) return prev;
          return [newReq, ...prev];
        });

        // Add to activity log
        const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setAdminActivities((prev) => [
          {
            id: `act-sse-${Date.now()}`,
            time: timeNow,
            message: `🚨 New emergency SOS from ${newReq.patientName || 'Patient'} (${newReq.severity})`,
            category: 'emergency',
          },
          ...prev.slice(0, 49),
        ]);

        // Add notification
        setAdminNotifications((prev) => [
          {
            id: `notif-sse-${Date.now()}`,
            title: `🚨 Emergency SOS — ${newReq.patientName || 'Patient'}`,
            desc: `Severity: ${newReq.severity} | ${newReq.complaint || 'Emergency situation'}`,
            time: 'Just now',
            type: 'EMERGENCY',
            category: 'urgent',
            unread: true,
            referenceId: newReq.id,
          },
          ...prev,
        ]);

      } else if (eventType === 'EMERGENCY_STATUS_UPDATE') {
        const update = payload as { emergency_id?: string; status?: string; allocatedBed?: string };
        if (update.emergency_id) {
          setAdminEmergencyRequests((prev) =>
            prev.map((r) =>
              r.id === update.emergency_id
                ? { ...r, status: (update.status || r.status) as EmergencyRequestStatus, allocatedBed: update.allocatedBed || r.allocatedBed }
                : r
            )
          );
        } else if (update.status === 'RESOLVED') {
          // General resolution: refresh data to ensure exact sync with DB
          const token = getStoredToken();
          if (token && hospitalId) {
            fetchEmergencyRequests(token, hospitalId).then((reqs) => {
              setAdminEmergencyRequests(reqs);
            }).catch(console.error);
          }
        }
      }
    });

    sseRef.current = source;
  }, [showToast]);

  // ─── Check stored auth on mount → restore session or show login ────────────
  useEffect(() => {
    let isMounted = true;
    const token = getStoredToken();
    const hospitalId = getStoredHospitalId();
    if (token && hospitalId) {
      // Validate session with backend before entering dashboard
      fetchHospitalDetail(token)
        .then((hospital) => {
          if (!isMounted) return;
          setDetailedHospital(hospital);
          setCurrentScreen('dashboard');
          loadAllData(token, hospitalId);
          setupSSE(hospitalId, token);
        })
        .catch(() => {
          if (!isMounted) return;
          clearAuth();
          setCurrentScreen('login');
        });
    } else {
      clearAuth();
      setCurrentScreen('login');
    }

    return () => {
      isMounted = false;
      // Cleanup SSE on unmount
      if (sseRef.current) {
        sseRef.current.close();
      }
    };
  }, [loadAllData, setupSSE]);

  // ─── Poll for Hospital Details (Real-time Bed Counts) ─────────────────────
  useEffect(() => {
    let intervalId: any;
    const token = getStoredToken();
    const hospitalId = getStoredHospitalId();
    if (token && hospitalId && currentScreen === 'dashboard') {
      intervalId = setInterval(async () => {
        try {
          const adminData = await fetchHospitalDetail(token);
          setDetailedHospital(adminData);
        } catch (err) {
          console.warn('Failed to poll hospital details:', err);
        }
      }, 5000);
    }
    return () => clearInterval(intervalId);
  }, [currentScreen]);

  // ─── Login handler ────────────────────────────────────────────────────────
  const handleLoginSuccess = useCallback((adminName: string) => {
    const token = getStoredToken();
    const hospitalId = getStoredHospitalId();
    if (token && hospitalId) {
      setCurrentScreen('dashboard');
      setAdminTab('dashboard');
      loadAllData(token, hospitalId);
      setupSSE(hospitalId, token);
      showToast(`Welcome back, ${adminName}`);
    }
  }, [loadAllData, setupSSE, showToast]);

  // ─── Sign out ─────────────────────────────────────────────────────────────
  const handleSignOut = useCallback(() => {
    if (sseRef.current) {
      sseRef.current.close();
      sseRef.current = null;
    }
    clearAuth();
    setAdminEmergencyRequests([]);
    setAdminActivities([]);
    setAdminNotifications([]);
    setDetailedHospital(INITIAL_DETAILED_HOSPITAL);
    setCurrentScreen('login');
    showToast('Signed out successfully');
  }, [showToast]);

  // ─── Emergency Request Actions ────────────────────────────────────────────
  const handleUpdateAdminRequestStatus = useCallback(async (
    reqId: string,
    newStatus: EmergencyRequestStatus,
    allocatedBed?: string
  ) => {
    const token = getStoredToken();

    // Optimistic local update
    setAdminEmergencyRequests((prev) =>
      prev.map((req) => (req.id === reqId ? { ...req, status: newStatus, allocatedBed } : req))
    );
    if (selectedAdminRequest?.id === reqId) {
      setSelectedAdminRequest((prev) => (prev ? { ...prev, status: newStatus, allocatedBed } : null));
    }

    const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setAdminActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        time: timeNow,
        message: `Emergency request ${reqId} updated to ${newStatus}${allocatedBed ? ` (${allocatedBed})` : ''}.`,
        category: 'emergency',
      },
      ...prev,
    ]);
    showToast(`Request updated to ${newStatus}`);

    // Backend sync
    if (token) {
      try {
        await updateEmergencyStatus(reqId, newStatus, token, allocatedBed);
      } catch (err) {
        console.error('Failed to sync emergency status:', err);
      }
    }
  }, [selectedAdminRequest, showToast]);

  // ─── Bed Occupancy Update ─────────────────────────────────────────────────
  const handleUpdateBedOccupancy = useCallback(async (deptId: string, bedTypeId: string, newOccupied: number) => {
    const token = getStoredToken();

    // Optimistic local update
    setDetailedHospital((prev) => ({
      ...prev,
      departments: prev.departments.map((dept) => {
        if (dept.id !== deptId) return dept;
        const updatedDept = {
          ...dept,
          beds: dept.beds.map((b) => {
            if (b.id !== bedTypeId) return b;
            const validOccupied = Math.max(0, Math.min(b.total, newOccupied));
            return { ...b, occupied: validOccupied, available: b.total - validOccupied };
          }),
        };
        
        setSelectedDepartmentDetail((curr) => curr?.id === deptId ? updatedDept : curr);
        return updatedDept;
      }),
    }));

    showToast('Bed count updated');

    // Backend sync
    if (token) {
      try {
        await updateBedOccupancy(bedTypeId, newOccupied, token);
      } catch (err) {
        console.error('Failed to sync bed occupancy:', err);
      }
    }
  }, [showToast]);

  // ─── Doctor Availability Update ───────────────────────────────────────────
  const handleUpdateDoctorAvailability = useCallback(async (
    deptId: string,
    docId: string,
    availability: 'ON DUTY' | 'OFF DUTY' | 'ON LEAVE'
  ) => {
    const token = getStoredToken();

    // Optimistic local update
    setDetailedHospital((prev) => ({
      ...prev,
      departments: prev.departments.map((dept) => {
        if (dept.id !== deptId) return dept;
        const updatedDept = {
          ...dept,
          doctors: dept.doctors.map((d) => (d.id !== docId ? d : { ...d, availability })),
        };
        setSelectedDepartmentDetail((curr) => curr?.id === deptId ? updatedDept : curr);
        return updatedDept;
      }),
    }));

    const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setAdminActivities((prev) => [
      { id: `act-${Date.now()}`, time: timeNow, message: `Doctor availability changed to ${availability}.`, category: 'doctor' },
      ...prev,
    ]);
    showToast(`Doctor availability set to ${availability}`);

    // Backend sync
    if (token) {
      try {
        await updateDoctorAvailability(docId, availability, token);
      } catch (err) {
        console.error('Failed to sync doctor availability:', err);
      }
    }
  }, [showToast]);

  // ─── Add Department ───────────────────────────────────────────────────────
  const handleAddDepartment = useCallback(async (newDept: DepartmentItem) => {
    const token = getStoredToken();

    // Optimistic local add
    setDetailedHospital((prev) => ({ ...prev, departments: [...prev.departments, newDept] }));
    showToast(`Department "${newDept.name}" added successfully`);

    // Backend sync
    if (token) {
      try {
        const saved = await addDepartment(newDept, token);
        // Update the local item with the real ID from backend
        setDetailedHospital((prev) => ({
          ...prev,
          departments: prev.departments.map((d) =>
            d.id === newDept.id ? { ...d, id: saved.id } : d
          ),
        }));
      } catch (err) {
        console.error('Failed to save department:', err);
      }
    }
  }, [showToast]);

  // ─── Add Doctor to Department ─────────────────────────────────────────────
  const handleAddDoctorToDept = useCallback((deptId: string, newDoc: DepartmentDoctor) => {
    setDetailedHospital((prev) => ({
      ...prev,
      departments: prev.departments.map((dept) => {
        if (dept.id !== deptId) return dept;
        const updatedDept = { ...dept, doctors: [...dept.doctors, newDoc] };
        setSelectedDepartmentDetail((curr) => curr?.id === deptId ? updatedDept : curr);
        return updatedDept;
      }),
    }));
    showToast(`Dr. ${newDoc.name} added to department`);
  }, [showToast]);

  // ─── Add Bed to Department ────────────────────────────────────────────────
  const handleAddBedToDept = useCallback(async (deptId: string, newBed: DepartmentBedType) => {
    const token = getStoredToken();

    // Optimistic local add
    setDetailedHospital((prev) => ({
      ...prev,
      departments: prev.departments.map((dept) => {
        if (dept.id !== deptId) return dept;
        const updatedDept = { ...dept, beds: [...dept.beds, newBed] };
        setSelectedDepartmentDetail((curr) => curr?.id === deptId ? updatedDept : curr);
        return updatedDept;
      }),
    }));
    showToast(`Bed "${newBed.bedType}" added`);

    // Backend sync
    if (token) {
      try {
        await addBedToDepartment(deptId, newBed.bedType, newBed.total, newBed.floorWard, token);
      } catch (err) {
        console.error('Failed to save bed:', err);
      }
    }
  }, [showToast]);

  // ─── Ambulance Fleet Handlers ─────────────────────────────────────────────
  const handleUpdateAmbulanceStatus = useCallback(async (
    id: string,
    status: 'AVAILABLE' | 'DISPATCHED' | 'MAINTENANCE' | 'OFF DUTY',
    location: string
  ) => {
    const token = getStoredToken();
    setAdminAmbulances((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status, current_location: location } : a))
    );
    showToast(`Ambulance status updated to ${status}`);

    if (token) {
      try {
        await updateHospitalAmbulanceStatus(id, status, location, token);
      } catch (err) {
        console.error('Failed to sync ambulance status:', err);
      }
    }
  }, [showToast]);

  const handleAddAmbulance = useCallback(async (ambulance: {
    ambulance_number: string;
    ambulance_type: string;
    driver_name: string;
    driver_phone: string;
    current_location: string;
  }) => {
    const token = getStoredToken();
    const tempAmb: AmbulanceVehicle = {
      id: `amb-${Date.now()}`,
      hospital_id: detailedHospital.id,
      ambulance_number: ambulance.ambulance_number,
      ambulance_type: ambulance.ambulance_type,
      driver_name: ambulance.driver_name,
      driver_phone: ambulance.driver_phone,
      status: 'AVAILABLE',
      current_location: ambulance.current_location,
    };
    setAdminAmbulances((prev) => [tempAmb, ...prev]);
    showToast(`Ambulance ${ambulance.ambulance_number} registered`);

    if (token) {
      try {
        const created = await createHospitalAmbulance(ambulance, token);
        if (created && created.id) {
          setAdminAmbulances((prev) =>
            prev.map((a) => (a.id === tempAmb.id ? created : a))
          );
        }
      } catch (err) {
        console.error('Failed to save ambulance:', err);
      }
    }
  }, [detailedHospital.id, showToast]);

  // ─── Hospital Profile Update ───────────────────────────────────────────────
  const handleUpdateHospitalProfile = useCallback((updatedProfile: {
    name: string;
    hospitalCode: string;
    adminName: string;
    adminEmail: string;
    address: string;
    contactPhone: string;
    emergencyDepartment: string;
    availableServices: string[];
  }) => {
    setDetailedHospital((prev) => ({
      ...prev,
      name: updatedProfile.name,
      hospitalCode: updatedProfile.hospitalCode,
      adminName: updatedProfile.adminName,
      adminEmail: updatedProfile.adminEmail,
      phone: updatedProfile.contactPhone,
      globalServices: updatedProfile.availableServices,
      location: { ...prev.location, address: updatedProfile.address },
      emergencyConfig: { ...prev.emergencyConfig, departmentName: updatedProfile.emergencyDepartment },
    }));
    showToast('Hospital profile updated');
  }, [showToast]);

  // ─── Onboarding Complete ──────────────────────────────────────────────────
  const handleCompleteOnboarding = useCallback(async (newHospital: DetailedHospital) => {
    setIsLoadingData(true);
    try {
      const payload = {
        hospitalCode: newHospital.hospitalCode,
        name: newHospital.name,
        type: newHospital.type,
        phone: newHospital.phone,
        emergencyPhone: newHospital.emergencyPhone,
        ambulancePhone: newHospital.emergencyConfig.ambulanceContact || newHospital.phone,
        email: newHospital.email,
        website: newHospital.website,
        establishedYear: newHospital.establishedYear,
        employeeCount: newHospital.employeeCount,
        description: newHospital.description,
        address: newHospital.location.address,
        city: newHospital.location.city,
        state: newHospital.location.state,
        pincode: newHospital.location.pincode,
        adminName: newHospital.adminName || 'Admin',
        adminEmail: newHospital.email,
        adminPassword: newHospital.adminPassword || 'secret'
      };
      
      const res = await registerHospital(payload);
      
      // Auto-login after registration
      const loginRes = await loginHospitalAdmin(res.hospitalCode, res.adminEmail, newHospital.adminPassword || 'secret');
      storeAuth(loginRes.access_token, loginRes.full_name, loginRes.hospital_id || res.id);
      
      setDetailedHospital(res);
      setCurrentScreen('dashboard');
      setAdminTab('dashboard');
      showToast(`Hospital "${res.name}" onboarded successfully!`);
    } catch (err: any) {
      showToast(err.message || 'Error registering hospital');
    } finally {
      setIsLoadingData(false);
    }
  }, [showToast]);

  // ─── Notification helpers ─────────────────────────────────────────────────
  const handleMarkNotificationRead = useCallback(async (id: string) => {
    const token = getStoredToken();
    setAdminNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, unread: false } : n)));
    if (token) {
      try { await markNotificationRead(id, token); } catch { /* ignore */ }
    }
  }, []);

  // ─── Derived state ────────────────────────────────────────────────────────
  const unreadNotificationsCount = adminNotifications.filter((n) => n.unread).length;
  const summary = calculateHospitalSummary(detailedHospital);

  // ─── Render: Login ────────────────────────────────────────────────────────
  if (currentScreen === 'login') {
    return (
      <HospitalAdminLogin
        onLoginSuccess={handleLoginSuccess}
        onStartOnboarding={() => setCurrentScreen('onboarding')}
      />
    );
  }

  // ─── Render: Onboarding ───────────────────────────────────────────────────
  if (currentScreen === 'onboarding') {
    return (
      <HospitalOnboardingWizard
        onCompleteOnboarding={handleCompleteOnboarding}
      />
    );
  }

  // ─── Render: Admin Console Dashboard ─────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#162a24] text-white flex flex-col antialiased selection:bg-[#2e594d] selection:text-white">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-4 z-50 bg-[#254d41] text-[#7ce7ba] px-4 py-2.5 rounded-xl border border-[#3b6657] shadow-xl text-xs font-semibold flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Loading overlay */}
      {isLoadingData && (
        <div className="fixed inset-0 z-40 bg-[#162a24]/80 flex items-center justify-center">
          <div className="bg-[#1e3a30] border border-[#2e594d] rounded-2xl p-6 flex items-center gap-4 shadow-2xl">
            <svg className="animate-spin w-6 h-6 text-[#4edea3]" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            <span className="text-sm font-semibold text-[#8adbb7]">Loading hospital data...</span>
          </div>
        </div>
      )}

      {/* Header */}
      <HospitalAdminHeader
        profile={{
          id: detailedHospital.id,
          name: detailedHospital.name,
          hospitalCode: detailedHospital.hospitalCode,
          adminName: detailedHospital.adminName || getStoredAdminName(),
          adminEmail: detailedHospital.adminEmail,
          address: detailedHospital.location.address,
          contactPhone: detailedHospital.phone,
          emergencyDepartment: detailedHospital.emergencyConfig.departmentName,
          availableServices: detailedHospital.globalServices,
        }}
        unreadCount={unreadNotificationsCount}
        onOpenNotifications={() => setAdminTab('notifications')}
        onOpenProfile={() => setAdminTab('profile')}
      />

      {/* Sidebar */}
      <HospitalAdminSidebar
        activeTab={adminTab}
        onTabChange={(tab) => setAdminTab(tab)}
        onSignOut={handleSignOut}
        departmentsCount={detailedHospital.departments.length}
        emergencyRequestsCount={adminEmergencyRequests.filter((r) => r.status === 'REQUEST CREATED' || r.status === 'HOSPITAL NOTIFIED').length}
        ambulanceRequestsCount={adminEmergencyRequests.filter((r) => (r.mode === 'ambulance' || r.ambulanceNumber) && (r.status === 'REQUEST CREATED' || r.status === 'HOSPITAL NOTIFIED')).length}
        unreadNotificationsCount={unreadNotificationsCount}
        isMobileOpen={isMobileAdminSidebarOpen}
        onCloseMobile={() => setIsMobileAdminSidebarOpen(false)}
        hospitalName={detailedHospital.name}
        hospitalCode={detailedHospital.hospitalCode}
      />

      {/* Main Content */}
      <div className="flex-1 md:pl-64 pt-16 pb-20 md:pb-6">
        {/* Mobile Header Bar */}
        <div className="md:hidden bg-[#1b322a] border-b border-[#27463c] px-4 py-2.5 flex items-center justify-between">
          <button
            onClick={() => setIsMobileAdminSidebarOpen(true)}
            className="flex items-center gap-2 text-xs font-semibold text-[#8adbb7] hover:text-white bg-[#224036] px-3 py-1.5 rounded-lg border border-[#2e5749]"
          >
            <span className="material-symbols-outlined text-[18px]">menu</span>
            <span>Admin Navigation</span>
          </button>
          <span className="text-[11px] font-mono text-[#81a89c]">{detailedHospital.hospitalCode}</span>
        </div>

        <main className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
          {adminTab === 'dashboard' && (
            <AdminDashboardOverview
              hospital={detailedHospital}
              emergencyRequests={adminEmergencyRequests}
              activities={adminActivities}
              onNavigateTab={(tab) => setAdminTab(tab)}
              onOpenRequestDetail={(req) => setSelectedAdminRequest(req)}
              onOpenDepartmentDetail={(dept) => setSelectedDepartmentDetail(dept)}
            />
          )}

          {adminTab === 'departments' && (
            <DepartmentsView
              departments={detailedHospital.departments}
              onOpenDepartmentDetail={(dept) => setSelectedDepartmentDetail(dept)}
              onAddDepartment={handleAddDepartment}
              hospitalName={detailedHospital.name}
              hospitalCode={detailedHospital.hospitalCode}
            />
          )}

          {adminTab === 'emergency-requests' && (
            <EmergencyRequestsView
              requests={adminEmergencyRequests}
              onSelectRequest={(req) => setSelectedAdminRequest(req)}
              onUpdateStatus={handleUpdateAdminRequestStatus}
              hospitalName={detailedHospital.name}
              hospitalCode={detailedHospital.hospitalCode}
            />
          )}

          {adminTab === 'ambulances' && (
            <AmbulanceManagementView
              ambulances={adminAmbulances}
              emergencyRequests={adminEmergencyRequests}
              hospitalName={detailedHospital.name}
              hospitalCode={detailedHospital.hospitalCode}
              onUpdateAmbulanceStatus={handleUpdateAmbulanceStatus}
              onAddAmbulance={handleAddAmbulance}
              onSelectEmergencyRequest={(req) => setSelectedAdminRequest(req)}
            />
          )}

          {adminTab === 'beds' && (
            <BedManagementView
              hospital={detailedHospital}
              onUpdateBedOccupied={handleUpdateBedOccupancy}
              onAddBedType={handleAddBedToDept}
            />
          )}

          {adminTab === 'doctors' && (
            <DoctorStaffView
              hospital={detailedHospital}
              onToggleDoctorStatus={handleUpdateDoctorAvailability}
              onAddDoctorToDepartment={handleAddDoctorToDept}
            />
          )}

          {adminTab === 'notifications' && (
            <HospitalNotificationsView
              notifications={adminNotifications}
              onMarkAllRead={() => {
                setAdminNotifications(prev => prev.map(n => ({ ...n, unread: false })));
              }}
              onNotificationClick={(notif) => {
                if (notif.type === 'EMERGENCY' || notif.type === 'EMERGENCY_SOS') {
                  setAdminTab('emergency-requests');
                  if (notif.referenceId) {
                    const req = adminEmergencyRequests.find(r => r.id === notif.referenceId);
                    if (req) {
                      setSelectedAdminRequest(req);
                    }
                  }
                  handleMarkNotificationRead(notif.id);
                }
              }}
            />
          )}

          {adminTab === 'profile' && (
            <HospitalProfileView
              profile={{
                id: detailedHospital.id,
                name: detailedHospital.name,
                hospitalCode: detailedHospital.hospitalCode,
                adminName: detailedHospital.adminName,
                adminEmail: detailedHospital.adminEmail,
                address: detailedHospital.location.address,
                contactPhone: detailedHospital.phone,
                emergencyDepartment: detailedHospital.emergencyConfig.departmentName,
                availableServices: detailedHospital.globalServices,
              }}
              onSaveProfile={handleUpdateHospitalProfile}
              onSignOut={handleSignOut}
            />
          )}
        </main>
      </div>

      {/* Mobile Navigation */}
      <div className="md:hidden">
        <HospitalAdminNav
          activeTab={adminTab}
          onTabChange={(tab) => setAdminTab(tab)}
          unreadNotificationsCount={unreadNotificationsCount}
          emergencyRequestsCount={adminEmergencyRequests.filter((r) => r.status === 'REQUEST CREATED' || r.status === 'HOSPITAL NOTIFIED').length}
        />
      </div>

      {/* Modals */}
      {selectedAdminRequest && (
        <EmergencyRequestDetailModal
          request={selectedAdminRequest}
          onClose={() => setSelectedAdminRequest(null)}
          onUpdateStatus={handleUpdateAdminRequestStatus}
          hospitalName={detailedHospital.name}
          hospitalCode={detailedHospital.hospitalCode}
        />
      )}

      {selectedDepartmentDetail && (
        <DepartmentDetailModal
          department={selectedDepartmentDetail}
          onClose={() => setSelectedDepartmentDetail(null)}
          onUpdateBedOccupied={handleUpdateBedOccupancy}
          onToggleDoctorStatus={handleUpdateDoctorAvailability}
          onAddBedType={handleAddBedToDept}
          onAddDoctor={handleAddDoctorToDept}
        />
      )}
    </div>
  );
}
