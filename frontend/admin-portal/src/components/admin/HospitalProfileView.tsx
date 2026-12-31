import React, { useState } from 'react';
import { HospitalProfile } from '../../types';

interface HospitalProfileViewProps {
  profile: HospitalProfile;
  onSaveProfile: (updated: HospitalProfile) => void;
  onSignOut?: () => void;
}

export const HospitalProfileView: React.FC<HospitalProfileViewProps> = ({
  profile,
  onSaveProfile,
  onSignOut,
}) => {
  const [name, setName] = useState(profile.name);
  const [address, setAddress] = useState(profile.address);
  const [contactPhone, setContactPhone] = useState(profile.contactPhone);
  const [emergencyDept, setEmergencyDept] = useState(profile.emergencyDepartment);
  const [adminName, setAdminName] = useState(profile.adminName);
  const [adminEmail, setAdminEmail] = useState(profile.adminEmail);
  const [isEditing, setIsEditing] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: HospitalProfile = {
      ...profile,
      name,
      address,
      contactPhone,
      emergencyDepartment: emergencyDept,
      adminName,
      adminEmail,
    };
    onSaveProfile(updated);
    setIsEditing(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setName(profile.name);
    setAddress(profile.address);
    setContactPhone(profile.contactPhone);
    setEmergencyDept(profile.emergencyDepartment);
    setAdminName(profile.adminName);
    setAdminEmail(profile.adminEmail);
  };

  const inputReadOnlyClass = 'bg-gray-50 cursor-default text-gray-600 border-gray-200';
  const inputEditableClass = 'bg-[#fafdfb] text-gray-900 border-gray-300 focus:border-[#1b3b32] focus:ring-1 focus:ring-[#1b3b32]';

  return (
    <div className="space-y-6 antialiased pb-12">
      {/* Hero Header Banner */}
      <div className="relative w-full h-[180px] rounded-3xl overflow-hidden shadow-sm border border-gray-100 bg-gradient-to-r from-[#1b3b32] to-[#2d5c4f]">
        <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] mix-blend-overlay"></div>
        <div className="absolute bottom-6 left-6 md:left-10 flex items-end gap-6">
          <div className="w-24 h-24 rounded-2xl bg-white shadow-md border-4 border-white flex items-center justify-center text-4xl font-bold text-[#1b3b32]">
            {profile.name.charAt(0)}
          </div>
          <div className="mb-2">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-white px-2 py-0.5 bg-white/20 rounded backdrop-blur-sm">
                Node ID: {profile.hospitalCode}
              </span>
              {isEditing && (
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-500 text-white animate-pulse">
                  EDITING MODE
                </span>
              )}
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-white tracking-tight font-headline-md drop-shadow-sm">
              {profile.name}
            </h2>
          </div>
        </div>
      </div>

      {/* Save Success Toast */}
      {saveSuccess && (
        <div className="bg-[#e1eee7] border border-[#b8dbc0] rounded-xl px-4 py-3 flex items-center gap-3 animate-in slide-in-from-top-4 shadow-sm mx-auto max-w-2xl">
          <span className="material-symbols-outlined text-[#1b3b32] text-[20px]">check_circle</span>
          <span className="text-sm font-semibold text-[#1b3b32]">Professional profile updated successfully!</span>
        </div>
      )}

      {/* Main Profile Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Form Settings */}
        <div className="lg:col-span-2">
          <div className="bg-white border border-[#eaeaea] rounded-3xl p-6 md:p-8 shadow-sm">
            <form onSubmit={handleSubmit} className="space-y-6">
              
              {/* Section 1 */}
              <div>
                <h3 className="text-base font-bold text-gray-900 font-headline-md flex items-center gap-2 mb-1">
                  <span className="material-symbols-outlined text-[#1b3b32] text-[20px]">domain</span>
                  Facility Details
                </h3>
                <p className="text-xs text-gray-500 mb-5 ml-7">
                  Public identity details for emergency network discovery.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 ml-7">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">Hospital Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      disabled={!isEditing}
                      onChange={(e) => setName(e.target.value)}
                      className={`w-full text-sm rounded-xl border py-2.5 px-3.5 outline-none transition-colors ${!isEditing ? inputReadOnlyClass : inputEditableClass}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">Network Code</label>
                    <input
                      type="text"
                      disabled
                      value={profile.hospitalCode}
                      className="w-full text-sm font-mono font-bold rounded-xl border border-gray-100 bg-gray-50 text-gray-500 py-2.5 px-3.5 outline-none cursor-not-allowed"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">Primary Address</label>
                    <input
                      type="text"
                      required
                      value={address}
                      disabled={!isEditing}
                      onChange={(e) => setAddress(e.target.value)}
                      className={`w-full text-sm rounded-xl border py-2.5 px-3.5 outline-none transition-colors ${!isEditing ? inputReadOnlyClass : inputEditableClass}`}
                    />
                  </div>
                </div>
              </div>

              <hr className="border-gray-100" />

              {/* Section 2 */}
              <div>
                <h3 className="text-base font-bold text-gray-900 font-headline-md flex items-center gap-2 mb-1">
                  <span className="material-symbols-outlined text-[#1b3b32] text-[20px]">admin_panel_settings</span>
                  Administrator Profile
                </h3>
                <p className="text-xs text-gray-500 mb-5 ml-7">
                  Operational and emergency contact credentials.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 ml-7">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">Admin Full Name</label>
                    <input
                      type="text"
                      required
                      value={adminName}
                      disabled={!isEditing}
                      onChange={(e) => setAdminName(e.target.value)}
                      className={`w-full text-sm rounded-xl border py-2.5 px-3.5 outline-none transition-colors ${!isEditing ? inputReadOnlyClass : inputEditableClass}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">Official Email</label>
                    <input
                      type="email"
                      required
                      value={adminEmail}
                      disabled={!isEditing}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      className={`w-full text-sm rounded-xl border py-2.5 px-3.5 outline-none transition-colors ${!isEditing ? inputReadOnlyClass : inputEditableClass}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">Emergency Phone</label>
                    <input
                      type="text"
                      required
                      value={contactPhone}
                      disabled={!isEditing}
                      onChange={(e) => setContactPhone(e.target.value)}
                      className={`w-full text-sm font-mono rounded-xl border py-2.5 px-3.5 outline-none transition-colors ${!isEditing ? inputReadOnlyClass : inputEditableClass}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">Emergency Dept.</label>
                    <input
                      type="text"
                      required
                      value={emergencyDept}
                      disabled={!isEditing}
                      onChange={(e) => setEmergencyDept(e.target.value)}
                      className={`w-full text-sm rounded-xl border py-2.5 px-3.5 outline-none transition-colors ${!isEditing ? inputReadOnlyClass : inputEditableClass}`}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-6 flex justify-end gap-3 border-t border-gray-100">
                {!isEditing ? (
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="px-6 py-2.5 rounded-xl bg-gray-900 hover:bg-black text-white text-sm font-bold transition-all cursor-pointer shadow-sm flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px]">edit_document</span>
                    <span>Edit Details</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleCancel}
                      className="px-6 py-2.5 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 text-sm font-bold transition-all cursor-pointer shadow-xs"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-[#1b3b32] hover:bg-[#122822] text-white text-sm font-bold transition-all cursor-pointer shadow-sm flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined text-[18px]">save</span>
                      <span>Save Changes</span>
                    </button>
                  </>
                )}
              </div>
            </form>
          </div>
        </div>

        {/* Right Column: Services & Info Widget */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white border border-[#eaeaea] rounded-3xl p-6 shadow-sm">
            <h3 className="text-sm font-bold text-gray-900 font-headline-md mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#1b3b32] text-[20px]">medical_services</span>
              Specialty Services
            </h3>
            <div className="flex flex-wrap gap-2">
              {profile.availableServices.map((svc) => (
                <span
                  key={svc}
                  className="px-3 py-1.5 rounded-lg bg-gray-50 text-gray-700 border border-gray-200 text-xs font-semibold"
                >
                  {svc}
                </span>
              ))}
            </div>
            {profile.availableServices.length === 0 && (
              <p className="text-xs text-gray-400 italic">No services listed.</p>
            )}
          </div>

          <div className="bg-[#f7faf8] border border-[#d2e2d8] rounded-3xl p-6 shadow-sm">
            <h3 className="text-sm font-bold text-gray-900 font-headline-md mb-2 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#1b3b32] text-[20px]">verified</span>
              Node Status
            </h3>
            <p className="text-xs text-gray-600 leading-relaxed mb-4">
              Your facility is fully integrated and verified on the MediNexus network. Active status ensures real-time patient routing.
            </p>
            <div className="flex items-center gap-2 text-xs font-bold text-[#1b3b32]">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              Active & Connected
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
