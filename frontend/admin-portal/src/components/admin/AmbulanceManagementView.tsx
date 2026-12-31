import React, { useState } from 'react';
import { AmbulanceVehicle, HospitalEmergencyRequest } from '../../types';

interface AmbulanceManagementViewProps {
  ambulances: AmbulanceVehicle[];
  emergencyRequests: HospitalEmergencyRequest[];
  hospitalName: string;
  hospitalCode: string;
  onUpdateAmbulanceStatus: (
    id: string,
    status: 'AVAILABLE' | 'DISPATCHED' | 'MAINTENANCE' | 'OFF DUTY',
    location: string
  ) => void;
  onAddAmbulance: (ambulance: {
    ambulance_number: string;
    ambulance_type: string;
    driver_name: string;
    driver_phone: string;
    current_location: string;
  }) => void;
  onSelectEmergencyRequest?: (req: HospitalEmergencyRequest) => void;
}

export const AmbulanceManagementView: React.FC<AmbulanceManagementViewProps> = ({
  ambulances,
  emergencyRequests,
  hospitalName,
  hospitalCode,
  onUpdateAmbulanceStatus,
  onAddAmbulance,
  onSelectEmergencyRequest,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'fleet' | 'sos-requests'>('sos-requests');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [selectedDispatchAmb, setSelectedDispatchAmb] = useState<Record<string, string>>({});

  // New ambulance modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [ambulanceNumber, setAmbulanceNumber] = useState('');
  const [ambulanceType, setAmbulanceType] = useState('');
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [location, setLocation] = useState('');

  // Filter incoming SOS ambulance requests: must be ambulance mode and active (not resolved/discharged/rejected)
  const ambulanceSosRequests = emergencyRequests.filter(
    (req) =>
      (req.mode === 'ambulance' || req.ambulanceNumber || req.complaint?.toLowerCase().includes('ambulance')) &&
      req.status !== 'RESOLVED' &&
      req.status !== 'DISCHARGED' &&
      req.status !== 'REJECTED'
  );

  const pendingSosCount = ambulanceSosRequests.filter(
    (r) => r.status === 'REQUEST CREATED' || r.status === 'HOSPITAL NOTIFIED'
  ).length;

  const handleCreateAmbulance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ambulanceNumber.trim() || !driverName.trim() || !driverPhone.trim()) return;

    onAddAmbulance({
      ambulance_number: ambulanceNumber.trim(),
      ambulance_type: ambulanceType,
      driver_name: driverName.trim(),
      driver_phone: driverPhone.trim(),
      current_location: location.trim() || 'ER Bay 1',
    });

    setAmbulanceNumber('');
    setDriverName('');
    setDriverPhone('');
    setShowAddModal(false);
  };

  const getStatusBadge = (status: AmbulanceVehicle['status']) => {
    switch (status) {
      case 'AVAILABLE':
        return 'bg-[#e6fcf5] text-[#0ca678] border-[#96f2d7]';
      case 'DISPATCHED':
        return 'bg-[#fff4e6] text-[#e8590c] border-[#ffd8a8] animate-pulse';
      case 'MAINTENANCE':
        return 'bg-[#fff9db] text-[#f59f00] border-[#ffec99]';
      case 'OFF DUTY':
      default:
        return 'bg-[#f1f3f5] text-[#495057] border-[#dee2e6]';
    }
  };

  const filteredAmbulances = ambulances.filter(
    (a) => filterStatus === 'ALL' || a.status === filterStatus
  );

  return (
    <div className="space-y-6 antialiased pb-12">
      {/* Top Banner */}
      <div className="bg-white border border-[#d2e2d8] rounded-2xl p-5 md:p-6 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#e8590c] px-2 py-0.5 bg-[#fff4e6] rounded border border-[#ffd8a8] flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">ambulance</span>
              <span>Fleet & SOS Dispatch Console</span>
            </span>
            <span className="text-xs text-[#526860] font-mono">
              Node {hospitalCode} ({hospitalName})
            </span>
          </div>
          <h2 className="text-xl md:text-2xl font-bold text-gray-900 mt-1 tracking-tight font-headline-md">
            Ambulance Fleet & SOS Emergency Management
          </h2>
          <p className="text-xs text-[#526860] mt-0.5">
            Real-time tracking of patient SOS ambulance requests, driver contacts, vehicle dispatch status, and hospital fleet control.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 rounded-xl bg-[#1b3b32] hover:bg-[#122822] text-white text-xs font-bold transition-all cursor-pointer shadow-xs flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">add_circle</span>
            <span>+ Add Ambulance Unit</span>
          </button>
        </div>
      </div>

      {/* Quick Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-red-200 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase font-bold text-red-700 tracking-wider">
              SOS Requests
            </span>
            <div className="w-8 h-8 rounded-xl bg-red-50 text-red-700 flex items-center justify-center font-bold">
              <span className="material-symbols-outlined text-[18px]">e911_emergency</span>
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-red-800 font-headline-md">
              {ambulanceSosRequests.length}
            </span>
            {pendingSosCount > 0 && (
              <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-red-600 text-white animate-pulse">
                {pendingSosCount} PENDING
              </span>
            )}
          </div>
          <p className="text-[11px] text-red-600/80 font-mono mt-0.5">
            Active patient SOS dispatches
          </p>
        </div>

        <div className="bg-white border border-[#d2e2d8] rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase font-bold text-[#1b3b32] tracking-wider">
              Total Fleet
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#e6fcf5] text-[#0ca678] flex items-center justify-center font-bold">
              <span className="material-symbols-outlined text-[18px]">local_shipping</span>
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-gray-900 font-headline-md">
              {ambulances.length}
            </span>
            <span className="text-xs font-mono text-[#0ca678] font-bold">
              {ambulances.filter((a) => a.status === 'AVAILABLE').length} Available
            </span>
          </div>
          <p className="text-[11px] text-[#526860] font-mono mt-0.5">
            Hospital ambulances registered
          </p>
        </div>

        <div className="bg-white border border-[#d2e2d8] rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase font-bold text-orange-700 tracking-wider">
              On Mission
            </span>
            <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-700 flex items-center justify-center font-bold">
              <span className="material-symbols-outlined text-[18px]">near_me</span>
            </div>
          </div>
          <div className="mt-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-orange-800 font-headline-md">
              {ambulances.filter((a) => a.status === 'DISPATCHED').length}
            </span>
          </div>
          <p className="text-[11px] text-gray-500 font-mono mt-0.5">
            Currently en route to patients
          </p>
        </div>

        <div className="bg-white border border-[#d2e2d8] rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase font-bold text-gray-600 tracking-wider">
              Available Drivers
            </span>
            <div className="w-8 h-8 rounded-xl bg-gray-100 text-gray-700 flex items-center justify-center font-bold">
              <span className="material-symbols-outlined text-[18px]">badge</span>
            </div>
          </div>
          <div className="mt-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-gray-900 font-headline-md">
              {ambulances.filter((a) => a.status === 'AVAILABLE').length}
            </span>
          </div>
          <p className="text-[11px] text-gray-500 font-mono mt-0.5">
            Ready for instant dispatch
          </p>
        </div>
      </div>

      {/* Tabs: Live SOS Queue vs Fleet Management */}
      <div className="bg-white border border-[#d2e2d8] rounded-2xl overflow-hidden shadow-2xs">
        <div className="flex border-b border-gray-200 bg-[#fafdfb] px-4 pt-2">
          <button
            onClick={() => setActiveSubTab('sos-requests')}
            className={`py-3 px-4 text-xs font-mono font-bold border-b-2 flex items-center gap-2 transition-all cursor-pointer ${
              activeSubTab === 'sos-requests'
                ? 'border-[#e8590c] text-[#e8590c] bg-white'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">crisis_alert</span>
            <span>Live Patient SOS Requests ({ambulanceSosRequests.length})</span>
            {pendingSosCount > 0 && (
              <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse"></span>
            )}
          </button>

          <button
            onClick={() => setActiveSubTab('fleet')}
            className={`py-3 px-4 text-xs font-mono font-bold border-b-2 flex items-center gap-2 transition-all cursor-pointer ${
              activeSubTab === 'fleet'
                ? 'border-[#1b3b32] text-[#1b3b32] bg-white'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">ambulance</span>
            <span>Hospital Ambulance Fleet ({ambulances.length})</span>
          </button>
        </div>

        {/* SUB-TAB 1: LIVE SOS AMBULANCE REQUESTS */}
        {activeSubTab === 'sos-requests' && (
          <div className="p-4 space-y-4">
            <div className="flex items-center justify-between text-xs text-gray-600">
              <span className="font-mono">
                Incoming emergencies where patients pressed <strong>Request Ambulance (Dispatch)</strong>:
              </span>
              <span className="font-mono text-[11px] text-[#e8590c] font-bold">
                ● Live updating via MediNexus SSE Event Stream
              </span>
            </div>

            {ambulanceSosRequests.length > 0 ? (
              <div className="space-y-3">
                {ambulanceSosRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-4 rounded-2xl border border-red-200 bg-[#fffbfb] hover:bg-[#fff7f7] transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-red-600 text-white font-mono font-bold text-[10px] animate-pulse flex items-center gap-1">
                          <span className="material-symbols-outlined text-[12px]">e911_emergency</span>
                          <span>PATIENT SOS AMBULANCE</span>
                        </span>
                        <span className="font-mono font-bold text-xs text-gray-900">
                          {req.id}
                        </span>
                        <span className="text-xs text-gray-500 font-mono">
                          {req.requestTime} ({req.timestamp})
                        </span>
                        <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-mono text-[10px] font-bold">
                          {req.status}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                        <div className="font-bold text-gray-900 flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[16px] text-gray-500">person</span>
                          <span>{req.patientName}</span>
                          <span className="font-mono text-[11px] text-gray-500">({req.ageGender})</span>
                        </div>
                        <div className="text-gray-600">
                          Complaint: <strong className="text-gray-900">"{req.complaint}"</strong>
                        </div>
                        <div className="text-[#1b3b32] font-semibold">
                          ER Care: {req.requiredCare}
                        </div>
                      </div>

                      {/* Patient Pickup Location & Navigation Link */}
                      <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                          <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-[16px]">location_on</span>
                          </div>
                          <div>
                            <span className="text-[10px] font-mono uppercase font-bold text-amber-900 block">
                              Patient Pickup Location
                            </span>
                            <span className="font-semibold text-gray-900 text-xs">
                              {req.patientLocation || 'Registered Patient Residence / Live GPS Coordinates'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {req.mapsLink && (
                            <a
                              href={req.mapsLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-amber-950 text-[11px] font-mono font-bold flex items-center gap-1 transition-all"
                            >
                              <span className="material-symbols-outlined text-[14px] text-[#0ca678]">map</span>
                              <span>Open Live GPS Route</span>
                            </a>
                          )}

                          {/* Send WhatsApp/SMS Location to Driver */}
                          {req.driverPhone && (
                            <a
                              href={`https://wa.me/${req.driverPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                                `🚨 *MEDINEXUS EMERGENCY SOS DISPATCH*\n\nPatient: *${req.patientName}*\nComplaint: *${req.complaint}*\nCare: *${req.requiredCare}*\nPickup Location: *${req.patientLocation || 'Patient Location'}*\n\n🗺️ *LIVE GPS NAVIGATION ROUTE:*\n${req.mapsLink || 'https://maps.google.com'}\n\nPlease proceed immediately!`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 rounded-lg bg-[#25D366] hover:bg-[#1ebe5b] text-white text-[11px] font-mono font-bold flex items-center gap-1 shadow-xs transition-all"
                            >
                              <span className="material-symbols-outlined text-[14px]">send</span>
                              <span>Send Route to Driver</span>
                            </a>
                          )}
                        </div>
                      </div>

                      {/* Ambulance & Driver Dispatch Box */}
                      <div className="bg-white border border-red-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-red-100 text-red-700 flex items-center justify-center">
                            <span className="material-symbols-outlined text-[20px]">ambulance</span>
                          </div>
                          <div>
                            <div className="text-[10px] uppercase font-mono text-gray-500 font-bold">
                              Assigned Ambulance Vehicle
                            </div>
                            <div className="font-mono font-bold text-red-950 text-xs">
                              {req.ambulanceNumber ? `${req.ambulanceNumber} (${req.ambulanceType || 'ALS'})` : 'Not assigned'}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-gray-100 text-gray-700 flex items-center justify-center">
                            <span className="material-symbols-outlined text-[20px]">badge</span>
                          </div>
                          <div>
                            <div className="text-[10px] uppercase font-mono text-gray-500 font-bold">
                              Driver Details
                            </div>
                            <div className="font-bold text-gray-900 text-xs flex items-center gap-2">
                              <span>{req.driverName || 'Unassigned'}</span>
                              {req.driverPhone && (
                                <a
                                  href={`tel:${req.driverPhone}`}
                                  className="text-red-700 hover:text-red-900 font-mono font-bold text-xs flex items-center gap-0.5 bg-red-50 px-2 py-0.5 rounded border border-red-200"
                                >
                                  <span className="material-symbols-outlined text-[12px]">call</span>
                                  <span>{req.driverPhone}</span>
                                </a>
                              )}
                            </div>
                          </div>
                        </div>

                        <div>
                          <div className="text-[10px] uppercase font-mono text-gray-500 font-bold">
                            Allocated ER Bed
                          </div>
                          <div className="font-mono font-bold text-[#1b3b32] text-xs">
                            {req.allocatedBed || 'ER Bed #04 (Reserved)'}
                          </div>
                        </div>
                      </div>

                      {/* Dispatch Ambulance & Select Available Driver */}
                      <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
                          <span className="material-symbols-outlined text-amber-700 text-[18px]">local_shipping</span>
                          <select
                            value={
                              selectedDispatchAmb[req.id] ||
                              ambulances.find((a) => a.status === 'AVAILABLE')?.id ||
                              ambulances[0]?.id ||
                              ''
                            }
                            onChange={(e) =>
                              setSelectedDispatchAmb((prev) => ({ ...prev, [req.id]: e.target.value }))
                            }
                            className="flex-1 min-w-[200px] text-xs font-mono rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-gray-800 outline-none"
                          >
                            {ambulances.length === 0 ? (
                              <option value="">No ambulances registered</option>
                            ) : (
                              ambulances.map((a) => (
                                <option key={a.id} value={a.id} disabled={a.status !== 'AVAILABLE'}>
                                  {a.ambulance_number} ({a.ambulance_type}) — {a.driver_name} ({a.driver_phone}) [{a.status}]
                                </option>
                              ))
                            )}
                          </select>
                        </div>
                        <button
                          type="button"
                          disabled={!ambulances.some((a) => a.status === 'AVAILABLE')}
                          onClick={() => {
                            const ambId =
                              selectedDispatchAmb[req.id] ||
                              ambulances.find((a) => a.status === 'AVAILABLE')?.id;
                            if (ambId) {
                              onUpdateAmbulanceStatus(ambId, 'DISPATCHED');
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#1b3b32] hover:bg-[#122822] disabled:opacity-50 text-white text-[11px] font-mono font-bold flex items-center gap-1 cursor-pointer shadow-xs transition-all"
                        >
                          <span className="material-symbols-outlined text-[15px]">ambulance</span>
                          <span>Dispatch Ambulance</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex md:flex-col items-end justify-between gap-2 shrink-0">
                      {onSelectEmergencyRequest && (
                        <button
                          onClick={() => onSelectEmergencyRequest(req)}
                          className="px-4 py-2 rounded-xl bg-[#1b3b32] hover:bg-[#122822] text-white text-xs font-bold transition-all cursor-pointer shadow-2xs flex items-center gap-1.5"
                        >
                          <span className="material-symbols-outlined text-[16px]">visibility</span>
                          <span>View SOS Details</span>
                        </button>
                      )}
                      <div className="flex items-center gap-1">
                        <a
                          href={`tel:${req.driverPhone || '8303936384'}`}
                          className="px-3 py-1.5 rounded-xl bg-red-100 hover:bg-red-200 text-red-800 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[16px]">call</span>
                          <span>Call</span>
                        </a>
                        {req.driverPhone && (
                          <a
                            href={`https://wa.me/${req.driverPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                              `🚨 *MEDINEXUS EMERGENCY SOS DISPATCH*\nPickup Location: ${req.patientLocation || 'Patient Location'}\nLive GPS Route: ${req.mapsLink || 'https://maps.google.com'}`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5b] text-white text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                            title="Send Location to Driver"
                          >
                            <span className="material-symbols-outlined text-[16px]">chat</span>
                            <span>WhatsApp</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-gray-500 font-mono bg-[#fafdfb] rounded-xl border border-dashed border-gray-200">
                <span className="material-symbols-outlined text-[36px] text-gray-400 block mb-1">
                  ambulance
                </span>
                No incoming patient SOS ambulance requests right now.
                <div className="text-[11px] text-gray-400 mt-1">
                  When a patient taps "Request Ambulance" on the patient portal, it pops up here with full driver and ambulance specs.
                </div>
              </div>
            )}
          </div>
        )}

        {/* SUB-TAB 2: FLEET INVENTORY MANAGEMENT */}
        {activeSubTab === 'fleet' && (
          <div className="p-4 space-y-4">
            {/* Filter */}
            <div className="flex items-center justify-between gap-3">
              <div className="text-xs font-mono font-bold text-gray-700">
                Hospital Ambulance Fleet Units ({ambulances.length})
              </div>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="text-xs font-mono rounded-xl border border-gray-300 bg-[#fafdfb] px-3 py-1.5 text-gray-800 outline-none"
              >
                <option value="ALL">Status: All</option>
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="DISPATCHED">DISPATCHED</option>
                <option value="MAINTENANCE">MAINTENANCE</option>
                <option value="OFF DUTY">OFF DUTY</option>
              </select>
            </div>

            {/* Fleet List */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredAmbulances.map((amb) => (
                <div
                  key={amb.id}
                  className="p-4 rounded-2xl border border-gray-200 bg-white hover:border-[#1b3b32] transition-colors space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 rounded-xl bg-[#e8f4ee] text-[#1b3b32] flex items-center justify-center font-bold">
                        <span className="material-symbols-outlined text-[22px]">ambulance</span>
                      </div>
                      <div>
                        <div className="font-mono font-bold text-gray-900 text-sm">
                          {amb.ambulance_number}
                        </div>
                        <div className="text-[11px] text-[#526860] font-medium">
                          {amb.ambulance_type}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold border ${getStatusBadge(
                        amb.status
                      )}`}
                    >
                      {amb.status}
                    </span>
                  </div>

                  <div className="bg-[#fafdfb] p-3 rounded-xl border border-gray-100 text-xs space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-500 font-mono text-[11px]">Assigned Driver:</span>
                      <strong className="text-gray-900">{amb.driver_name}</strong>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-500 font-mono text-[11px]">Driver Phone:</span>
                      <a
                        href={`tel:${amb.driver_phone}`}
                        className="text-[#1b3b32] hover:underline font-mono font-bold"
                      >
                        {amb.driver_phone}
                      </a>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-500 font-mono text-[11px]">Current Location:</span>
                      <span className="text-gray-700 font-mono text-[11px]">{amb.current_location}</span>
                    </div>
                  </div>

                  {/* Actions / Status Change */}
                  <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-gray-500">Change Status:</span>
                    <select
                      value={amb.status}
                      onChange={(e) =>
                        onUpdateAmbulanceStatus(
                          amb.id,
                          e.target.value as AmbulanceVehicle['status'],
                          amb.current_location
                        )
                      }
                      className="text-xs font-mono font-bold rounded-lg border border-gray-300 py-1 px-2.5 bg-white text-gray-800 outline-none cursor-pointer"
                    >
                      <option value="AVAILABLE">AVAILABLE</option>
                      <option value="DISPATCHED">DISPATCHED</option>
                      <option value="MAINTENANCE">MAINTENANCE</option>
                      <option value="OFF DUTY">OFF DUTY</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Add Ambulance Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 antialiased">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs animate-in fade-in"
            onClick={() => setShowAddModal(false)}
          />
          <div className="relative z-10 w-full max-w-md bg-white border border-[#d2e2d8] rounded-2xl shadow-xl overflow-hidden animate-in zoom-in-95">
            <div className="p-4 bg-[#1b3b32] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px]">ambulance</span>
                <h3 className="text-sm font-bold">Register New Ambulance Unit</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-gray-300 hover:text-white cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleCreateAmbulance} className="p-5 space-y-3.5 text-xs text-gray-800">
              <div>
                <label className="block text-[10px] font-mono font-bold uppercase text-gray-600 mb-1">
                  Ambulance Plate / Vehicle Number *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. DL-01-AMB-809"
                  value={ambulanceNumber}
                  onChange={(e) => setAmbulanceNumber(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-gray-300 font-mono text-xs outline-none focus:border-[#1b3b32]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono font-bold uppercase text-gray-600 mb-1">
                  Ambulance Category / Equipment *
                </label>
                <select
                  value={ambulanceType}
                  onChange={(e) => setAmbulanceType(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-gray-300 font-mono text-xs outline-none bg-white focus:border-[#1b3b32]"
                >
                  <option value="ALS (Advanced Life Support)">ALS (Advanced Life Support)</option>
                  <option value="BLS (Basic Life Support)">BLS (Basic Life Support)</option>
                  <option value="Critical Care Mobile ICU">Critical Care Mobile ICU</option>
                  <option value="Neonatal Transport Unit">Neonatal Transport Unit</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono font-bold uppercase text-gray-600 mb-1">
                  Assigned Driver Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rajesh Kumar"
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-gray-300 text-xs outline-none focus:border-[#1b3b32]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono font-bold uppercase text-gray-600 mb-1">
                  Driver Phone Contact *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. +91 83039 36384"
                  value={driverPhone}
                  onChange={(e) => setDriverPhone(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-gray-300 font-mono text-xs outline-none focus:border-[#1b3b32]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono font-bold uppercase text-gray-600 mb-1">
                  Station Location
                </label>
                <input
                  type="text"
                  placeholder="e.g. Hospital ER Ambulance Bay 1"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-gray-300 text-xs outline-none focus:border-[#1b3b32]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#1b3b32] hover:bg-[#122822] text-white font-bold text-xs cursor-pointer shadow-xs flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[16px]">save</span>
                  <span>Register Unit</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
