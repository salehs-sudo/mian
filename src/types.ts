export type LeadStatus = 'new' | 'researching' | 'contacted' | 'interested' | 'not_interested' | 'converted';

export type ProjectCategory = 
  | 'Technology'
  | 'Games'
  | 'Design'
  | 'Film'
  | 'Music'
  | 'Art'
  | 'Publishing'
  | 'Food'
  | 'Fashion'
  | 'Photography';

export type LaunchStatus = 'coming_soon' | 'pre_launch' | 'launching_this_week' | 'launching_this_month';

export interface KickstarterProject {
  id: string;
  title: string;
  creator: string;
  creatorEmail?: string;
  creatorLocation: string;
  category: ProjectCategory;
  description: string;
  fundingGoal: number;
  currency: string;
  launchDate: string;
  estimatedEndDate: string;
  status: LaunchStatus;
  backers: number;
  earlyBirdPerks: boolean;
  socialLinks: {
    twitter?: string;
    instagram?: string;
    website?: string;
  };
  tags: string[];
  leadStatus: LeadStatus;
  notes: string;
  addedDate: string;
  priority: 'low' | 'medium' | 'high';
}

export interface DashboardStats {
  totalLeads: number;
  newLeads: number;
  contacted: number;
  converted: number;
  thisWeekLaunches: number;
}

export interface FilterState {
  category: ProjectCategory | 'all';
  status: LaunchStatus | 'all';
  leadStatus: LeadStatus | 'all';
  priority: 'low' | 'medium' | 'high' | 'all';
  searchQuery: string;
}
