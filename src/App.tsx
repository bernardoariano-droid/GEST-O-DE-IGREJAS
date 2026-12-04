/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { Sidebar, NavSection } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { LoginPage } from './components/LoginPage';
import { SuperAdminPage } from './components/SuperAdminPage';
import { OverviewPage } from './components/OverviewPage';
import { MembersPage } from './components/MembersPage';
import { BaptismsPage } from './components/BaptismsPage';
import { RolesPage } from './components/RolesPage';
import { CongregationsPage } from './components/CongregationsPage';
import { DepartmentsPage } from './components/DepartmentsPage';
import { EventsPage } from './components/EventsPage';
import { PastoralCarePage } from './components/PastoralCarePage';
import { FinancePage } from './components/FinancePage';
import { ReportsPage } from './components/ReportsPage';
import { CommunicationsPage } from './components/CommunicationsPage';
import { SettingsUsersPage } from './components/SettingsUsersPage';
import { useChurchStore } from './hooks/useChurchStore';
import {
  getAllowedNavSections,
  getPermissionDefinition,
  resolveEffectivePermissions,
} from './utils/permissions';

export default function App() {
  const {
    data,
    fullPlatformState,
    organizations,
    activeOrgId,
    sessionMode,
    authSession,
    authLoading,
    passwordRecoveryMode,
    syncStatus,
    syncMessage,
    clearSyncMessage,
    auditLogs,
    supportTickets,
    loginWithCredentials,
    resendConfirmationEmail,
    registerWithSupabase,
    requestPasswordReset,
    completePasswordRecovery,
    loginWithGoogle,
    logout,
    switchOrganization,
    createOrganization,
    updateOrganizationProfile,
    setOrganizationStatus,
    updateOrganizationSubscription,
    addSupportTicket,
    updateSupportTicketStatus,
    deleteOrganization,
    clearAuditLogs,
    updateProfile,
    uploadOrgLogo,
    removeOrgLogo,
    updateStructure,
    addMember,
    addMembersBulk,
    updateMember,
    deleteMember,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addEvent,
    updateEvent,
    deleteEvent,
    addSchedule,
    updateSchedule,
    deleteSchedule,
    addCongregation,
    updateCongregation,
    deleteCongregation,
    addDepartment,
    updateDepartment,
    deleteDepartment,
    addEbdClass,
    updateEbdClass,
    deleteEbdClass,
    addPastoralVisit,
    updatePastoralVisit,
    deletePastoralVisit,
    addNotice,
    updateNotice,
    deleteNotice,
    addUserToOrganization,
    updateUserInOrganization,
    deleteUserFromOrganization,
    importFullBackup,
    resetToSeed,
  } = useChurchStore();

  const permDef = useMemo(
    () =>
      resolveEffectivePermissions(
        authSession.permissionRole,
        authSession.customPermissions
      ),
    [authSession.permissionRole, authSession.customPermissions]
  );

  const allowedSections = useMemo(
    () =>
      getAllowedNavSections(
        authSession.permissionRole,
        false,
        authSession.customPermissions
      ),
    [authSession.permissionRole, authSession.customPermissions]
  );

  const [activeSection, setActiveSection] = useState<NavSection>(
    allowedSections[0] ?? 'overview'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [memberTrigger, setMemberTrigger] = useState(0);
  const [baptismTrigger, setBaptismTrigger] = useState(0);
  const [roleTrigger, setRoleTrigger] = useState(0);
  const [congregationTrigger, setCongregationTrigger] = useState(0);
  const [departmentTrigger, setDepartmentTrigger] = useState(0);
  const [eventTrigger, setEventTrigger] = useState(0);
  const [pastoralTrigger, setPastoralTrigger] = useState(0);
  const [financeTrigger, setFinanceTrigger] = useState(0);
  const [noticeTrigger, setNoticeTrigger] = useState(0);
  const [userTrigger, setUserTrigger] = useState(0);
  const [newOrgTrigger, setNewOrgTrigger] = useState(0);

  useEffect(() => {
    if (!allowedSections.includes(activeSection)) {
      setActiveSection(allowedSections[0] ?? 'overview');
    }
  }, [allowedSections, activeSection]);

  const canTriggerPrimaryAction = useMemo(() => {
    const caps = permDef.capabilities;
    switch (activeSection) {
      case 'super_admin':
        return caps.manageOrganizations;
      case 'overview':
        return caps.manageFinance;
      case 'members':
        return caps.manageMembers;
      case 'baptisms':
        return caps.manageBaptisms;
      case 'roles':
        return caps.manageDepartments || caps.manageMembers;
      case 'congregations':
        return caps.manageCongregations;
      case 'departments':
        return caps.manageDepartments || caps.manageEbd;
      case 'events':
        return caps.manageEvents;
      case 'pastoral':
        return caps.managePastoral;
      case 'finance':
        return caps.manageFinance;
      case 'reports':
        return caps.readReports;
      case 'communications':
        return caps.manageCommunications;
      case 'settings':
        return caps.manageUsers;
      default:
        return false;
    }
  }, [activeSection, permDef]);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F7FC] text-[#0F2347]">
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white px-8 py-7 shadow-sm">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#137A3D] border-t-transparent" />
          <p className="text-sm font-medium text-slate-600">
            A verificar sessão autenticada...
          </p>
        </div>
      </div>
    );
  }

  if (!authSession.isAuthenticated || passwordRecoveryMode) {
    return (
      <LoginPage
        passwordRecoveryMode={passwordRecoveryMode}
        externalError={syncStatus === 'error' ? syncMessage : null}
        onLogin={async (identifier, password) => {
          const res = await loginWithCredentials(identifier, password);
          if (res.ok && res.role) {
            const def = getPermissionDefinition(res.role);
            setActiveSection(def.level === 1 ? 'super_admin' : 'overview');
          }
          return res;
        }}
        onRegister={registerWithSupabase}
        onResendConfirmation={resendConfirmationEmail}
        onRequestPasswordReset={requestPasswordReset}
        onCompletePasswordRecovery={completePasswordRecovery}
        onGoogleLogin={loginWithGoogle}
      />
    );
  }

  const handlePrimaryAction = () => {
    if (!canTriggerPrimaryAction) return;
    switch (activeSection) {
      case 'super_admin':
        setNewOrgTrigger((c) => c + 1);
        break;
      case 'overview':
        setActiveSection('finance');
        setFinanceTrigger((c) => c + 1);
        break;
      case 'members':
        setMemberTrigger((c) => c + 1);
        break;
      case 'baptisms':
        setBaptismTrigger((c) => c + 1);
        break;
      case 'roles':
        setRoleTrigger((c) => c + 1);
        break;
      case 'congregations':
        setCongregationTrigger((c) => c + 1);
        break;
      case 'departments':
        setDepartmentTrigger((c) => c + 1);
        break;
      case 'events':
        setEventTrigger((c) => c + 1);
        break;
      case 'pastoral':
        setPastoralTrigger((c) => c + 1);
        break;
      case 'finance':
        setFinanceTrigger((c) => c + 1);
        break;
      case 'reports':
        window.print();
        break;
      case 'communications':
        setNoticeTrigger((c) => c + 1);
        break;
      case 'settings':
        setUserTrigger((c) => c + 1);
        break;
    }
  };

  const pendingTasksCount =
    authSession.permissionLevel === 1
      ? supportTickets.filter((t) => t.status !== 'Resolvido').length
      : (allowedSections.includes('roles')
          ? data.schedules.filter((s) => s.status === 'Pendente').length
          : 0) +
        (allowedSections.includes('pastoral')
          ? data.pastoralVisits.filter((v) => v.status === 'Pendente').length
          : 0);

  const isOrgProfile = authSession.permissionLevel !== 1;

  return (
    <div className="flex min-h-screen bg-[#F4F7FC] text-[#0F2347]">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        authSession={authSession}
        allowedSections={allowedSections}
        profile={data.profile}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeSection={activeSection}
          activeOrg={data}
          organizations={organizations}
          authSession={authSession}
          allowedSections={allowedSections}
          canTriggerPrimaryAction={canTriggerPrimaryAction}
          notices={data.notices}
          pendingTasksCount={pendingTasksCount}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onPrimaryAction={handlePrimaryAction}
          onSelectSection={setActiveSection}
          onSwitchOrg={switchOrganization}
          onLogout={logout}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl space-y-6">
            {syncMessage && (syncStatus === 'error' || syncStatus === 'schema_pending') && (
              <div
                className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium ${
                  syncStatus === 'error'
                    ? 'border-red-200 bg-red-50 text-red-800'
                    : 'border-amber-200 bg-amber-50 text-amber-900'
                }`}
              >
                <span>{syncMessage}</span>
                <button
                  type="button"
                  onClick={clearSyncMessage}
                  className="rounded-md bg-white/80 px-2.5 py-1 text-[11px] font-semibold hover:bg-white"
                >
                  Fechar
                </button>
              </div>
            )}

            {activeSection !== 'super_admin' && data.profile.accountStatus === 'Suspensa' && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
                Esta organização encontra-se com o estado <strong>Suspensa</strong> no Painel do Super Administrador.
              </div>
            )}

            {activeSection === 'super_admin' && authSession.permissionLevel === 1 && (
              <SuperAdminPage
                organizations={organizations}
                activeOrgId={activeOrgId}
                auditLogs={auditLogs}
                supportTickets={supportTickets}
                fullPlatformState={fullPlatformState}
                onCreateOrganization={createOrganization}
                onUpdateOrganizationProfile={updateOrganizationProfile}
                onSetOrganizationStatus={setOrganizationStatus}
                onUpdateOrganizationSubscription={updateOrganizationSubscription}
                onAddSupportTicket={addSupportTicket}
                onUpdateSupportTicketStatus={updateSupportTicketStatus}
                onDeleteOrganization={deleteOrganization}
                onClearAuditLogs={clearAuditLogs}
                onImportPlatformBackup={importFullBackup}
                onResetSeed={resetToSeed}
                openCreateTrigger={newOrgTrigger}
              />
            )}

            {isOrgProfile && activeSection === 'overview' && allowedSections.includes('overview') && (
              <OverviewPage
                profile={data.profile}
                members={data.members}
                transactions={data.transactions}
                events={data.events}
                schedules={data.schedules}
                congregations={data.congregations}
                ebdClasses={data.ebdClasses ?? []}
                notices={data.notices}
                authSession={authSession}
                allowedSections={allowedSections}
                onNavigate={setActiveSection}
              />
            )}

            {isOrgProfile && activeSection === 'members' && allowedSections.includes('members') && (
              <MembersPage
                members={data.members}
                structure={data.structure}
                congregations={data.congregations}
                organizations={organizations}
                activeOrgId={activeOrgId}
                sessionMode={sessionMode}
                canManageMembers={permDef.capabilities.manageMembers}
                canIssueDeclarations={permDef.capabilities.issueDeclarations}
                users={data.users}
                onAddMember={addMember}
                onAddMembersBulk={addMembersBulk}
                onUpdateMember={updateMember}
                onDeleteMember={deleteMember}
                onGrantSystemAccess={addUserToOrganization}
                openCreateTrigger={memberTrigger}
              />
            )}

            {isOrgProfile && activeSection === 'baptisms' && allowedSections.includes('baptisms') && (
              <BaptismsPage
                profile={data.profile}
                members={data.members}
                onUpdateMember={updateMember}
                openCreateTrigger={baptismTrigger}
                canManage={permDef.capabilities.manageBaptisms}
              />
            )}

            {isOrgProfile && activeSection === 'roles' && allowedSections.includes('roles') && (
              <RolesPage
                profile={data.profile}
                structure={data.structure}
                departments={data.departments}
                members={data.members}
                schedules={data.schedules}
                onUpdateMember={updateMember}
                onAddSchedule={addSchedule}
                onUpdateSchedule={updateSchedule}
                onDeleteSchedule={deleteSchedule}
                openCreateTrigger={roleTrigger}
                canManageRoles={permDef.capabilities.manageMembers}
              />
            )}

            {isOrgProfile && activeSection === 'congregations' && allowedSections.includes('congregations') && (
              <CongregationsPage
                organization={data}
                congregations={data.congregations}
                hierarchyLevels={data.structure.hierarchyLevels}
                users={data.users}
                onAddCongregation={addCongregation}
                onUpdateCongregation={updateCongregation}
                onDeleteCongregation={deleteCongregation}
                onAddUserToOrg={addUserToOrganization}
                onUpdateUserInOrg={updateUserInOrganization}
                onUpdateStructure={updateStructure}
                openCreateTrigger={congregationTrigger}
                canManage={permDef.capabilities.manageCongregations}
                canManageUsers={permDef.capabilities.manageUsers}
                canManageStructure={permDef.capabilities.manageStructure}
              />
            )}

            {isOrgProfile && activeSection === 'departments' && allowedSections.includes('departments') && (
              <DepartmentsPage
                departments={data.departments}
                ebdClasses={data.ebdClasses ?? []}
                members={data.members}
                defaultTab={authSession.permissionLevel === 10 ? 'ebd' : 'departamentos'}
                canManageDepartments={permDef.capabilities.manageDepartments}
                canManageEbd={permDef.capabilities.manageEbd}
                onAddDepartment={addDepartment}
                onUpdateDepartment={updateDepartment}
                onDeleteDepartment={deleteDepartment}
                onAddEbdClass={addEbdClass}
                onUpdateEbdClass={updateEbdClass}
                onDeleteEbdClass={deleteEbdClass}
                openCreateTrigger={departmentTrigger}
              />
            )}

            {isOrgProfile && activeSection === 'events' && allowedSections.includes('events') && (
              <EventsPage
                events={data.events}
                onAddEvent={addEvent}
                onUpdateEvent={updateEvent}
                onDeleteEvent={deleteEvent}
                openCreateTrigger={eventTrigger}
                canManage={permDef.capabilities.manageEvents}
              />
            )}

            {isOrgProfile && activeSection === 'pastoral' && allowedSections.includes('pastoral') && (
              <PastoralCarePage
                visits={data.pastoralVisits}
                members={data.members}
                onAddVisit={addPastoralVisit}
                onUpdateVisit={updatePastoralVisit}
                onDeleteVisit={deletePastoralVisit}
                openCreateTrigger={pastoralTrigger}
              />
            )}

            {isOrgProfile && activeSection === 'finance' && allowedSections.includes('finance') && (
              <FinancePage
                profile={data.profile}
                transactions={data.transactions}
                members={data.members}
                onAddTransaction={addTransaction}
                onUpdateTransaction={updateTransaction}
                onDeleteTransaction={deleteTransaction}
                openCreateTrigger={financeTrigger}
              />
            )}

            {isOrgProfile && activeSection === 'reports' && allowedSections.includes('reports') && (
              <ReportsPage
                profile={data.profile}
                transactions={data.transactions}
                members={data.members}
                roles={data.structure.roles}
                canViewFinancialReports={
                  permDef.capabilities.manageFinance || permDef.level === 3
                }
                canViewDocuments={
                  permDef.capabilities.issueDeclarations ||
                  permDef.level === 3 ||
                  permDef.level === 4 ||
                  permDef.level === 5
                }
                canManageMembers={permDef.capabilities.manageMembers}
                onUpdateMember={updateMember}
              />
            )}

            {isOrgProfile && activeSection === 'communications' && allowedSections.includes('communications') && (
              <CommunicationsPage
                notices={data.notices}
                onAddNotice={addNotice}
                onUpdateNotice={updateNotice}
                onDeleteNotice={deleteNotice}
                openCreateTrigger={noticeTrigger}
                canManage={permDef.capabilities.manageCommunications}
              />
            )}

            {isOrgProfile && activeSection === 'settings' && allowedSections.includes('settings') && (
              <SettingsUsersPage
                sessionMode={sessionMode}
                profile={data.profile}
                structure={data.structure}
                organizations={organizations}
                activeOrgId={activeOrgId}
                users={data.users}
                members={data.members}
                congregations={data.congregations}
                fullData={data}
                onOpenSuperAdmin={() => setActiveSection('super_admin')}
                onSwitchOrganization={switchOrganization}
                onCreateOrganization={createOrganization}
                onDeleteOrganization={deleteOrganization}
                onSaveProfile={updateProfile}
                onUploadOrgLogo={uploadOrgLogo}
                onRemoveOrgLogo={removeOrgLogo}
                onSaveStructure={updateStructure}
                onAddUserToOrg={addUserToOrganization}
                onUpdateUserInOrg={updateUserInOrganization}
                onDeleteUserFromOrg={deleteUserFromOrganization}
                onImportBackup={importFullBackup}
                onResetSeed={resetToSeed}
                openCreateTrigger={userTrigger}
                openNewOrgTrigger={newOrgTrigger}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
