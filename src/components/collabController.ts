import type React from 'react';
import type {
  EngiMatchProject, EngiMatchTeammate, Language, MyProject, ProfileTaxonomies, ProjectApplication, ProjectDetail,
  ProjectInvitation, ProjectRole, ProjectStatus, ProjectSummary, PublicProfile,
} from '../types';
import type { RoleSkillInput } from '../projects/projectApi';
import type { ProjectsCopy } from './ProjectsTab';
import type { RecruitmentCopy } from './ProjectRecruitmentPanel';
import type { EngiMatchCopy } from './EngiMatchTab';

/**
 * Read/act views of the existing collaboration state owners, for the DEV-only V12 presentation.
 * Every field is an existing state value or handler (same calls, arguments and notices as the
 * legacy buttons); nothing here adds behaviour.
 */
export type ProjectFormValue = {
  title: string; description: string; primary_discipline_id: string; status: ProjectStatus; visibility: MyProject['visibility'];
};

export type ProjectsController = {
  lang: Language;
  copy: ProjectsCopy;
  statusLabels: Record<ProjectStatus, string>;
  authenticated: boolean;
  requireAuth: () => void;
  mode: 'mine' | 'discover' | 'requests';
  setMode: (mode: 'mine' | 'discover' | 'requests') => void;
  loading: boolean;
  saving: boolean;
  error: string;
  notice: string;
  taxonomies: ProfileTaxonomies | null;
  mine: MyProject[];
  discovered: ProjectSummary[];
  hasMoreMine: boolean;
  hasMoreDiscover: boolean;
  loadMoreMine: () => void;
  loadMoreDiscover: () => void;
  filters: { query: string; discipline: string; status: string };
  setFilters: (filters: { query: string; discipline: string; status: string }) => void;
  runDiscovery: () => void;
  creating: boolean;
  startCreate: () => void;
  cancelCreate: () => void;
  form: ProjectFormValue;
  setForm: (form: ProjectFormValue) => void;
  submitCreate: (event: React.FormEvent) => void;
  selected: ProjectDetail | MyProject | null;
  isOwner: boolean;
  openProject: (id: string) => void;
  closeProject: () => void;
  editing: boolean;
  startEdit: (project: MyProject) => void;
  cancelEdit: () => void;
  submitEdit: (event: React.FormEvent) => void;
  archive: () => void;
  /** ProjectRecruitmentPanel for the selected project (legacy condition: taxonomies loaded). */
  recruitment: React.ReactNode;
  /** ProjectRequestsPanel (applications and invitations of the current user). */
  requests: React.ReactNode;
};

export type RoleFormValue = {
  title: string; description: string; discipline_id: string; positions_total: number; status: 'open' | 'filled' | 'closed'; skills: RoleSkillInput[];
};

export type RecruitmentController = {
  lang: Language;
  copy: RecruitmentCopy;
  project: ProjectDetail;
  owner: boolean;
  taxonomies: ProfileTaxonomies;
  canAddRole: boolean;
  roles: ProjectRole[];
  applicationsForRole: (roleId: string) => ProjectApplication[];
  invitations: ProjectInvitation[];
  candidates: PublicProfile[];
  loading: boolean;
  saving: boolean;
  error: string;
  notice: string;
  creating: boolean;
  editingId: string | null;
  form: RoleFormValue;
  setForm: (form: RoleFormValue) => void;
  startCreate: () => void;
  cancelEditor: () => void;
  saveRole: () => void;
  editRole: (role: ProjectRole) => void;
  closeRole: (role: ProjectRole) => void;
  inviteeFor: (roleId: string) => string;
  setInvitee: (roleId: string, profileId: string) => void;
  noteFor: (key: string) => string;
  setNote: (key: string, value: string) => void;
  invite: (role: ProjectRole) => void;
  apply: (role: ProjectRole) => void;
  acceptApplication: (application: ProjectApplication) => void;
  rejectApplication: (application: ProjectApplication) => void;
  cancelInvitation: (invitation: ProjectInvitation) => void;
  openConversation: (profileId: string) => void;
};

export type RequestsController = {
  lang: Language;
  copy: RecruitmentCopy;
  applications: ProjectApplication[];
  invitations: ProjectInvitation[];
  loading: boolean;
  error: string;
  /** Id of the application/invitation whose request is in flight (one at a time). */
  busyId: string | null;
  /** Success notice key (English), localized by the V12 copy. */
  notice: string;
  withdraw: (application: ProjectApplication) => void;
  acceptInvitation: (invitation: ProjectInvitation) => void;
  rejectInvitation: (invitation: ProjectInvitation) => void;
  openConversation: (profileId: string, projectId: string) => void;
};

export type EngiMatchController = {
  lang: Language;
  copy: EngiMatchCopy;
  authenticated: boolean;
  requireAuth: () => void;
  mode: 'teammate' | 'project';
  setMode: (mode: 'teammate' | 'project') => void;
  projects: MyProject[];
  projectId: string;
  setProjectId: (id: string) => void;
  roles: ProjectRole[];
  roleId: string;
  setRoleId: (id: string) => void;
  teammates: EngiMatchTeammate[];
  projectMatches: EngiMatchProject[];
  loading: boolean;
  searched: boolean;
  error: string;
  acted: Set<string>;
  acting: Set<string>;
  findTeammates: () => void;
  reloadProjects: () => void;
  invite: (match: EngiMatchTeammate) => void;
  apply: (match: EngiMatchProject) => void;
};

/** The V12 renderers ProjectsTab hands to itself and to its embedded recruitment / requests panels. */
export type ProjectsRenderers = {
  projects: (controller: ProjectsController) => React.ReactNode;
  recruitment: (controller: RecruitmentController) => React.ReactNode;
  requests: (controller: RequestsController) => React.ReactNode;
};
