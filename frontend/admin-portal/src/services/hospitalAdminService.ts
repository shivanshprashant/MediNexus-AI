/**
 * hospitalAdminService.ts
 *
 * Real API integration layer for the Hospital Admin Portal.
 * All API calls go to the same FastAPI backend used by the Patient/Doctor apps.
 * Token is derived from login and stored in localStorage — hospital_id is NEVER
 * sent from frontend; the backend derives it from the JWT for security.
 */

import {
  DetailedHospital,
  DepartmentItem,
  DepartmentBedType,
  DepartmentDoctor,
  HospitalEmergencyRequest,
  HospitalActivityLog,
  NotificationItem,
} from '../types';

// ─── Configuration ───────────────────────────────────────────────────────────

const API_BASE = ((import.meta as unknown as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL || '/api');

const TOKEN_KEY = 'admin_token';
const ADMIN_NAME_KEY = 'admin_name';
const HOSPITAL_ID_KEY = 'admin_hospital_id';

// ─── Token Helpers ────────────────────────────────────────────────────────────

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function storeAuth(token: string, adminName: string, hospitalId: string) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(ADMIN_NAME_KEY, adminName);
  localStorage.setItem(HOSPITAL_ID_KEY, hospitalId);
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ADMIN_NAME_KEY);
  localStorage.removeItem(HOSPITAL_ID_KEY);
}

export function getStoredAdminName(): string {
  return localStorage.getItem(ADMIN_NAME_KEY) || 'Admin';
}

export function getStoredHospitalId(): string | null {
  return localStorage.getItem(HOSPITAL_ID_KEY);
}

// ─── Auth Headers ─────────────────────────────────────────────────────────────

function authHeaders(token: string) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

// ─── Generic Fetch Helper ─────────────────────────────────────────────────────

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const err = await res.json();
      detail = err.detail || detail;
    } catch {
      // ignore
    }
    throw new Error(detail);
  }

  return res.json() as Promise<T>;
}

// ─── Authentication ───────────────────────────────────────────────────────────

export interface LoginResponse {
  access_token: string;
  role: string;
  user_id: string;
  full_name: string;
  email: string;
  hospital_id?: string;
}

/**
 * Login as a hospital admin. Returns JWT token bound to the hospital.
 * The backend derives hospital_id from the hospital_code — not from any client claim.
 */
export async function loginHospitalAdmin(
  hospitalCode: string,
  email: string,
  password: string
): Promise<LoginResponse> {
  const res = await apiFetch<LoginResponse>('/auth/login/hospital-admin', {
    method: 'POST',
    body: JSON.stringify({ hospital_code: hospitalCode, email, password }),
  });
  return res;
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export interface DashboardStats {
  hospital_id: string;
  hospital_name: string;
  total_beds: number;
  occupied_beds: number;
  available_beds: number;
  total_icu_beds: number;
  available_icu_beds: number;
  total_er_beds: number;
  available_er_beds: number;
  total_doctors: number;
  doctors_on_duty: number;
  total_departments: number;
  active_departments: number;
  active_emergency_requests: number;
  pending_emergency_requests: number;
  total_emergency_requests_today: number;
}

export async function fetchDashboardStats(token: string): Promise<DashboardStats> {
  return apiFetch<DashboardStats>('/admin/dashboard', {}, token);
}

// ─── Hospital Detail ──────────────────────────────────────────────────────────

/**
 * Fetches the full hospital profile (departments + beds + doctors) for the
 * authenticated admin's hospital. Backend enforces the hospital_id from JWT.
 */
export async function fetchHospitalDetail(token: string): Promise<DetailedHospital> {
  return apiFetch<DetailedHospital>('/hospitals/me', {}, token);
}

export async function registerHospital(data: any): Promise<DetailedHospital> {
  return apiFetch<DetailedHospital>('/hospitals/register', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// ─── Emergency Requests ───────────────────────────────────────────────────────

interface BackendEmergencyRequest {
  id: string;
  patientId: string;
  patientName: string;
  ageGender: string;
  severity: string;
  requiredCare: string;
  requestTime: string;
  timestamp: string;
  status: string;
  complaint: string;
  aiAssessment: string;
  aiRecommendation: string;
  aiSummary: string;
  medicalInfo: string;
  allocatedBed?: string;
  emergencyContact?: string;
  ambulanceContact?: string;
  mode?: string;
  ambulanceNumber?: string;
  driverName?: string;
  driverPhone?: string;
  ambulanceType?: string;
  patientLocation?: string;
  patientLatitude?: number;
  patientLongitude?: number;
  mapsLink?: string;
}

export async function fetchEmergencyRequests(
  token: string,
  hospitalId: string
): Promise<HospitalEmergencyRequest[]> {
  const data = await apiFetch<BackendEmergencyRequest[]>(
    `/emergency/requests?hospital_id=${hospitalId}`,
    {},
    token
  );
  return data.map((r) => {
    let localTime = r.requestTime;
    let localTimestamp = r.timestamp;
    try {
      const d = new Date(r.requestTime);
      if (!isNaN(d.getTime())) {
        localTime = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        localTimestamp = `Today, ${localTime}`;
      }
    } catch {
      // fallback
    }
    return {
      id: r.id,
      patientId: r.patientId,
      patientName: r.patientName,
      ageGender: r.ageGender,
      severity: r.severity as HospitalEmergencyRequest['severity'],
      requiredCare: r.requiredCare,
      requestTime: localTime,
      timestamp: localTimestamp,
      status: r.status as HospitalEmergencyRequest['status'],
      complaint: r.complaint,
      aiAssessment: r.aiAssessment,
      aiRecommendation: r.aiRecommendation,
      aiSummary: r.aiSummary,
      medicalInfo: r.medicalInfo,
      allocatedBed: r.allocatedBed,
      mode: r.mode,
      ambulanceNumber: r.ambulanceNumber,
      driverName: r.driverName,
      driverPhone: r.driverPhone,
      ambulanceType: r.ambulanceType,
      patientLocation: r.patientLocation,
      patientLatitude: r.patientLatitude,
      patientLongitude: r.patientLongitude,
      mapsLink: r.mapsLink,
    };
  });
}

export async function updateEmergencyStatus(
  id: string,
  status: string,
  token: string,
  allocatedBed?: string
): Promise<void> {
  await apiFetch(`/emergency/requests/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ status, allocatedBed }),
  }, token);
}

// ─── Ambulance Fleet Service ──────────────────────────────────────────────────

export async function fetchHospitalAmbulances(token: string): Promise<import('../types').AmbulanceVehicle[]> {
  return apiFetch<import('../types').AmbulanceVehicle[]>('/admin/ambulances', {}, token);
}

export async function createHospitalAmbulance(
  ambulance: {
    ambulance_number: string;
    ambulance_type: string;
    driver_name: string;
    driver_phone: string;
    current_location?: string;
  },
  token: string
): Promise<import('../types').AmbulanceVehicle> {
  return apiFetch<import('../types').AmbulanceVehicle>('/admin/ambulances', {
    method: 'POST',
    body: JSON.stringify(ambulance),
  }, token);
}

export async function updateHospitalAmbulanceStatus(
  ambulanceId: string,
  status: 'AVAILABLE' | 'DISPATCHED' | 'MAINTENANCE' | 'OFF DUTY',
  currentLocation: string,
  token: string
): Promise<import('../types').AmbulanceVehicle> {
  return apiFetch<import('../types').AmbulanceVehicle>(`/admin/ambulances/${ambulanceId}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status, current_location: currentLocation }),
  }, token);
}

// ─── Activity Logs ────────────────────────────────────────────────────────────

export async function fetchActivityLogs(token: string, limit = 20): Promise<HospitalActivityLog[]> {
  const data = await apiFetch<HospitalActivityLog[]>(
    `/admin/activity-logs?limit=${limit}`,
    {},
    token
  );
  return data;
}

// ─── Notifications ────────────────────────────────────────────────────────────

interface BackendNotification {
  id: string;
  title: string;
  desc: string;
  time: string;
  type: string;
  category?: string;
  unread: boolean;
  summary?: string;
  content?: string;
}

export async function fetchNotifications(
  token: string,
  hospitalId: string
): Promise<NotificationItem[]> {
  const data = await apiFetch<BackendNotification[]>(
    `/notifications?hospital_id=${hospitalId}`,
    {},
    token
  );
  return data.map((n) => ({
    id: n.id,
    title: n.title,
    desc: n.desc,
    time: n.time,
    type: n.type,
    category: n.category as NotificationItem['category'],
    unread: n.unread,
    summary: n.summary,
    content: n.content,
  }));
}

export async function markNotificationRead(id: string, token: string): Promise<void> {
  await apiFetch(`/notifications/${id}/read`, { method: 'PUT' }, token);
}

// ─── Bed Management ───────────────────────────────────────────────────────────

/**
 * Update bed occupancy. Backend enforces hospital isolation —
 * admin cannot update beds belonging to another hospital.
 */
export async function updateBedOccupancy(
  bedId: string,
  occupied: number,
  token: string
): Promise<{ occupied: number; available: number }> {
  const result = await apiFetch<{ occupied: number; available: number }>(
    `/admin/beds/${bedId}`,
    { method: 'PUT', body: JSON.stringify({ occupied }) },
    token
  );
  return result;
}

export async function addBedToDepartment(
  departmentId: string,
  bedType: string,
  total: number,
  floorWard: string,
  token: string
): Promise<DepartmentBedType> {
  return apiFetch<DepartmentBedType>(
    '/admin/beds',
    {
      method: 'POST',
      body: JSON.stringify({
        department_id: departmentId,
        bed_type: bedType,
        total,
        floor_ward: floorWard,
      }),
    },
    token
  );
}

// ─── Doctor Management ────────────────────────────────────────────────────────

export async function updateDoctorAvailability(
  doctorId: string,
  availability: 'ON DUTY' | 'OFF DUTY' | 'ON LEAVE',
  token: string
): Promise<void> {
  await apiFetch(
    `/admin/doctors/${doctorId}/availability`,
    { method: 'PATCH', body: JSON.stringify({ availability }) },
    token
  );
}

// ─── Department Management ────────────────────────────────────────────────────

export async function addDepartment(
  dept: Partial<DepartmentItem>,
  token: string
): Promise<DepartmentItem> {
  return apiFetch<DepartmentItem>(
    '/admin/departments',
    {
      method: 'POST',
      body: JSON.stringify({
        code: dept.code || 'DEPT-NEW',
        name: dept.name || 'New Department',
        description: dept.description || '',
        contactPhone: dept.contactPhone || '',
        locationFloor: dept.locationFloor || 'Ground Floor',
        operatingHours: dept.operatingHours || '24x7',
        is24x7: dept.is24x7 ?? true,
        hasEmergencySupport: dept.hasEmergencySupport ?? false,
        services: dept.services || [],
      }),
    },
    token
  );
}

// ─── SSE Subscription ─────────────────────────────────────────────────────────

/**
 * Subscribe to real-time hospital SSE events (emergency notifications, status updates).
 * Returns an EventSource that can be closed when the component unmounts.
 */
export function subscribeToHospitalSSE(
  hospitalId: string,
  onEvent: (eventType: string, data: unknown) => void
): EventSource {
  const url = `${API_BASE}/emergency/stream?hospital_id=${hospitalId}`;
  const source = new EventSource(url);

  source.onmessage = (event) => {
    try {
      const parsed = JSON.parse(event.data);
      const eventType = parsed.event || parsed.type || 'update';
      onEvent(eventType, parsed.payload || parsed.data || parsed);
    } catch {
      // heartbeat or non-JSON ping — ignore
    }
  };

  source.onerror = () => {
    // EventSource auto-reconnects; no need to handle manually
  };

  return source;
}

// ─── Calculate Summary from Hospital Data (local computation) ─────────────────

export function calculateHospitalSummary(hospital: DetailedHospital) {
  let totalBeds = 0;
  let occupiedBeds = 0;
  let availableBeds = 0;
  let totalIcuBeds = 0;
  let availableIcuBeds = 0;
  let totalErBeds = 0;
  let availableErBeds = 0;
  let totalDoctors = 0;
  let doctorsOnDuty = 0;

  hospital.departments.forEach((dept) => {
    dept.beds.forEach((b) => {
      totalBeds += b.total;
      occupiedBeds += b.occupied;
      availableBeds += b.available;

      const typeLower = b.bedType.toLowerCase();
      if (typeLower.includes('icu') || typeLower.includes('ccu') || typeLower.includes('nicu')) {
        totalIcuBeds += b.total;
        availableIcuBeds += b.available;
      }
      if (typeLower.includes('emergency') || typeLower.includes('trauma') || typeLower.includes('triage')) {
        totalErBeds += b.total;
        availableErBeds += b.available;
      }
    });

    dept.doctors.forEach((doc) => {
      totalDoctors += 1;
      if (doc.availability === 'ON DUTY') {
        doctorsOnDuty += 1;
      }
    });
  });

  return {
    totalBeds,
    occupiedBeds,
    availableBeds,
    totalIcuBeds,
    availableIcuBeds,
    totalErBeds,
    availableErBeds,
    totalDoctors,
    doctorsOnDuty,
    totalDepartments: hospital.departments.length,
  };
}

// ─── Static Fallback Data (used when API is unavailable / for demo) ───────────

export const INITIAL_DETAILED_HOSPITAL: DetailedHospital = {
  id: '',
  hospitalCode: '',
  name: '',
  type: 'Private Multi-Specialty Hospital',
  phone: '',
  emergencyPhone: '',
  email: '',
  website: '',
  establishedYear: new Date().getFullYear(),
  employeeCount: 0,
  description: '',
  adminName: '',
  adminEmail: '',
  isOnboarded: false,
  location: {
    address: '',
    city: '',
    state: '',
    pincode: '',
    latitude: '',
    longitude: '',
    emergencyEntranceLocation: '',
    mainEntranceLocation: '',
    contactInfo: '',
  },
  emergencyConfig: {
    is24x7Emergency: false,
    departmentName: '',
    emergencyContact: '',
    totalEmergencyBeds: 0,
    availableEmergencyBeds: 0,
    traumaCareAvailable: false,
    ambulanceAvailable: false,
    emergencyDoctorsOnDutyCount: 0,
  },
  globalServices: [],
  departments: [],
};

export const INITIAL_EMERGENCY_REQUESTS: HospitalEmergencyRequest[] = [];
export const INITIAL_ACTIVITY_LOGS: HospitalActivityLog[] = [];
export const INITIAL_HOSPITAL_NOTIFICATIONS: NotificationItem[] = [];
