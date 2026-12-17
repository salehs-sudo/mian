import { useState, useMemo, useCallback } from 'react';
import { 
  Rocket, Search, Filter, Download, BarChart3, Users, 
  TrendingUp, Clock, Star, Mail, Globe, Twitter, 
  Instagram, ChevronDown, ChevronUp, Plus, X, 
  CheckCircle2, AlertCircle, Eye, Tag, Calendar,
  MapPin, Target, Zap, RefreshCw, ArrowUpDown,
  FileSpreadsheet, Bookmark, Send, Heart
} from 'lucide-react';
import { KickstarterProject, FilterState, LeadStatus, LaunchStatus, ProjectCategory } from './types';
import { mockProjects, categories, launchStatuses, leadStatuses } from './data';

// Campaign statuses that still represent future activity.
// The sample dataset in data.ts uses these values; anything else
// (e.g. a hypothetical 'live' / 'ended' status) is treated as past.
const UPCOMING_STATUSES: LaunchStatus[] = ['pre_launch', 'coming_soon', 'launching_this_week', 'launching_this_month'];

// Only campaigns that have not yet ended count as upcoming leads.
// A project qualifies when:
//   1. its status is one of the pre-launch / about-to-launch states, and
//   2. its estimated campaign end date is still in the future (or unknown).
const isUpcomingProject = (p: KickstarterProject) => {
  if (!UPCOMING_STATUSES.includes(p.status)) return false;
  if (p.estimatedEndDate) {
    const end = new Date(p.estimatedEndDate).getTime();
    if (!Number.isNaN(end) && end <= Date.now()) return false;
  }
  return true;
};

export default function App() {
  const [projects, setProjects] = useState<KickstarterProject[]>(mockProjects);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'projects' | 'leads'>('dashboard');
  // Leads are restricted to upcoming Technology projects by default
  const [filters, setFilters] = useState<FilterState>({
    category: 'Technology',
    status: 'all',
    leadStatus: 'all',
    priority: 'all',
    searchQuery: ''
  });
  const [techOnly, setTechOnly] = useState(true);
  const [selectedProject, setSelectedProject] = useState<KickstarterProject | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState<'launchDate' | 'fundingGoal' | 'priority'>('launchDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Upcoming technology leads (techOnly toggle enforces Technology category)
  const techLeads = useMemo(
    () => projects.filter(p => (!techOnly || p.category === 'Technology') && isUpcomingProject(p)),
    [projects, techOnly]
  );

  // Filter and sort projects
  const filteredProjects = useMemo(() => {
    let result = [...techLeads];

    if (filters.searchQuery) {
      const query = filters.searchQuery.toLowerCase();
      result = result.filter(p => 
        p.title.toLowerCase().includes(query) ||
        p.creator.toLowerCase().includes(query) ||
        p.tags.some(t => t.toLowerCase().includes(query)) ||
        p.category.toLowerCase().includes(query)
      );
    }

    if (filters.category !== 'all') {
      result = result.filter(p => p.category === filters.category);
    }

    if (filters.status !== 'all') {
      result = result.filter(p => p.status === filters.status);
    }

    if (filters.leadStatus !== 'all') {
      result = result.filter(p => p.leadStatus === filters.leadStatus);
    }

    if (filters.priority !== 'all') {
      result = result.filter(p => p.priority === filters.priority);
    }

    result.sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'launchDate') {
        comparison = new Date(a.launchDate).getTime() - new Date(b.launchDate).getTime();
      } else if (sortBy === 'fundingGoal') {
        comparison = a.fundingGoal - b.fundingGoal;
      } else if (sortBy === 'priority') {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        comparison = priorityOrder[a.priority] - priorityOrder[b.priority];
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [techLeads, filters, sortBy, sortOrder]);

  // Dashboard stats (upcoming technology leads only)
  const stats = useMemo(() => ({
    totalLeads: techLeads.length,
    newLeads: techLeads.filter(p => p.leadStatus === 'new').length,
    contacted: techLeads.filter(p => p.leadStatus === 'contacted').length,
    researching: techLeads.filter(p => p.leadStatus === 'researching').length,
    interested: techLeads.filter(p => p.leadStatus === 'interested').length,
    converted: techLeads.filter(p => p.leadStatus === 'converted').length,
    thisWeekLaunches: techLeads.filter(p => p.status === 'launching_this_week').length,
    thisMonthLaunches: techLeads.filter(p => p.status === 'launching_this_month').length,
    comingSoon: techLeads.filter(p => p.status === 'coming_soon').length,
    highPriority: techLeads.filter(p => p.priority === 'high').length,
  }), [techLeads]);

  // Update lead status
  const updateLeadStatus = useCallback((id: string, status: LeadStatus) => {
    setProjects(prev => prev.map(p => p.id === id ? { ...p, leadStatus: status } : p));
    if (selectedProject?.id === id) {
      setSelectedProject(prev => prev ? { ...prev, leadStatus: status } : null);
    }
  }, [selectedProject]);

  // Update notes
  const updateNotes = useCallback((id: string, notes: string) => {
    setProjects(prev => prev.map(p => p.id === id ? { ...p, notes } : p));
    if (selectedProject?.id === id) {
      setSelectedProject(prev => prev ? { ...prev, notes } : null);
    }
  }, [selectedProject]);

  // Update priority
  const updatePriority = useCallback((id: string, priority: 'low' | 'medium' | 'high') => {
    setProjects(prev => prev.map(p => p.id === id ? { ...p, priority } : p));
    if (selectedProject?.id === id) {
      setSelectedProject(prev => prev ? { ...prev, priority } : null);
    }
  }, [selectedProject]);

  // Export to CSV
  const exportToCSV = useCallback(() => {
    const headers = ['Title', 'Creator', 'Email', 'Category', 'Launch Date', 'Funding Goal', 'Status', 'Lead Status', 'Priority', 'Location', 'Notes'];
    const rows = filteredProjects.map(p => [
      p.title,
      p.creator,
      p.creatorEmail || '',
      p.category,
      p.launchDate,
      `$${p.fundingGoal.toLocaleString()}`,
      p.status.replace(/_/g, ' '),
      p.leadStatus.replace(/_/g, ' '),
      p.priority,
      p.creatorLocation,
      p.notes
    ]);
    
    const csv = [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kickstarter_leads_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [filteredProjects]);

  const getStatusColor = (status: LaunchStatus) => {
    switch (status) {
      case 'launching_this_week': return 'bg-red-100 text-red-700 border-red-200';
      case 'launching_this_month': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'coming_soon': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'pre_launch': return 'bg-purple-100 text-purple-700 border-purple-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getStatusLabel = (status: LaunchStatus) => {
    switch (status) {
      case 'launching_this_week': return '🔥 Launching This Week';
      case 'launching_this_month': return '⏰ This Month';
      case 'coming_soon': return '📅 Coming Soon';
      case 'pre_launch': return '🚀 Pre-Launch';
      default: return status;
    }
  };

  const getLeadStatusColor = (status: LeadStatus) => {
    switch (status) {
      case 'new': return 'bg-blue-500';
      case 'researching': return 'bg-yellow-500';
      case 'contacted': return 'bg-purple-500';
      case 'interested': return 'bg-green-500';
      case 'not_interested': return 'bg-gray-500';
      case 'converted': return 'bg-emerald-500';
      default: return 'bg-gray-500';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-50';
      case 'medium': return 'text-yellow-600 bg-yellow-50';
      case 'low': return 'text-green-600 bg-green-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  // Dashboard Component
  const Dashboard = () => (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          icon={<Users size={24} />} 
          label="Total Leads" 
          value={stats.totalLeads} 
          color="bg-blue-500" 
        />
        <StatCard 
          icon={<Zap size={24} />} 
          label="This Week" 
          value={stats.thisWeekLaunches} 
          color="bg-red-500" 
        />
        <StatCard 
          icon={<Clock size={24} />} 
          label="This Month" 
          value={stats.thisMonthLaunches} 
          color="bg-orange-500" 
        />
        <StatCard 
          icon={<Star size={24} />} 
          label="High Priority" 
          value={stats.highPriority} 
          color="bg-purple-500" 
        />
      </div>

      {/* Lead Pipeline */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Target size={20} className="text-indigo-500" />
          Lead Pipeline
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <PipelineCard label="New" count={stats.newLeads} color="bg-blue-100 text-blue-700" />
          <PipelineCard label="Researching" count={stats.researching} color="bg-yellow-100 text-yellow-700" />
          <PipelineCard label="Contacted" count={stats.contacted} color="bg-purple-100 text-purple-700" />
          <PipelineCard label="Interested" count={stats.interested} color="bg-green-100 text-green-700" />
          <PipelineCard label="Converted" count={stats.converted} color="bg-emerald-100 text-emerald-700" />
        </div>
      </div>

      {/* Upcoming Launches */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Rocket size={20} className="text-red-500" />
          Launching This Week
        </h3>
        <div className="space-y-3">
          {techLeads
            .filter(p => p.status === 'launching_this_week')
            .sort((a, b) => new Date(a.launchDate).getTime() - new Date(b.launchDate).getTime())
            .map(project => (
              <div 
                key={project.id}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition cursor-pointer"
                onClick={() => { setSelectedProject(project); setActiveTab('leads'); }}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${getLeadStatusColor(project.leadStatus)}`}></div>
                  <div>
                    <p className="font-medium text-gray-800">{project.title}</p>
                    <p className="text-sm text-gray-500">{project.creator} • {project.category}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-700">${project.fundingGoal.toLocaleString()}</p>
                  <p className="text-xs text-gray-500">{project.launchDate}</p>
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <BarChart3 size={20} className="text-green-500" />
          Category Breakdown
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {categories.map(cat => {
            const count = techLeads.filter(p => p.category === cat).length;
            return (
              <div key={cat} className="text-center p-3 bg-gray-50 rounded-lg">
                <p className="text-2xl font-bold text-indigo-600">{count}</p>
                <p className="text-xs text-gray-600 mt-1">{cat}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  // Projects List Component
  const ProjectsList = () => (
    <div className="space-y-4">
      {/* Search and Filter Bar */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search projects, creators, tags..."
              value={filters.searchQuery}
              onChange={(e) => setFilters(prev => ({ ...prev, searchQuery: e.target.value }))}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
          <button
            onClick={() => {
              setTechOnly(prev => {
                const next = !prev;
                if (next) setFilters(f => ({ ...f, category: 'Technology' }));
                return next;
              });
            }}
            title={techOnly ? 'Showing only upcoming Technology leads — click to show all categories' : 'Click to restrict to upcoming Technology leads'}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition ${
              techOnly ? 'bg-indigo-600 border-indigo-600 text-white hover:bg-indigo-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            <Zap size={18} />
            Tech Only
          </button>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition ${
              showFilters ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            <Filter size={18} />
            Filters
            {showFilters ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          <button
            onClick={exportToCSV}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
          >
            <Download size={18} />
            Export CSV
          </button>
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Category</label>
              <select
                value={filters.category}
                onChange={(e) => {
                  const cat = e.target.value as ProjectCategory | 'all';
                  setFilters(prev => ({ ...prev, category: cat }));
                  if (cat !== 'Technology') setTechOnly(false);
                }}
                disabled={techOnly}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
              >
                <option value="all">All Categories</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Launch Status</label>
              <select
                value={filters.status}
                onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as LaunchStatus | 'all' }))}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {launchStatuses.map(s => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Lead Status</label>
              <select
                value={filters.leadStatus}
                onChange={(e) => setFilters(prev => ({ ...prev, leadStatus: e.target.value as LeadStatus | 'all' }))}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {leadStatuses.map(s => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Priority</label>
              <select
                value={filters.priority}
                onChange={(e) => setFilters(prev => ({ ...prev, priority: e.target.value as 'low' | 'medium' | 'high' | 'all' }))}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="all">All Priorities</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Sort Controls */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">
          Showing <span className="font-medium text-gray-700">{filteredProjects.length}</span>{techOnly ? ' upcoming technology projects' : ' upcoming projects'}
        </p>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">Sort by:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'launchDate' | 'fundingGoal' | 'priority')}
            className="px-3 py-1 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="launchDate">Launch Date</option>
            <option value="fundingGoal">Funding Goal</option>
            <option value="priority">Priority</option>
          </select>
          <button
            onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
            className="p-1.5 border border-gray-200 rounded-lg hover:bg-gray-50"
          >
            <ArrowUpDown size={16} className="text-gray-500" />
          </button>
        </div>
      </div>

      {/* Project Cards */}
      <div className="grid gap-4">
        {filteredProjects.map(project => (
          <ProjectCard 
            key={project.id} 
            project={project} 
            onSelect={() => { setSelectedProject(project); setActiveTab('leads'); }}
            getStatusColor={getStatusColor}
            getStatusLabel={getStatusLabel}
            getLeadStatusColor={getLeadStatusColor}
            getPriorityColor={getPriorityColor}
          />
        ))}
      </div>

      {filteredProjects.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <Search size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500 text-lg">No projects match your filters</p>
          <p className="text-gray-400 text-sm mt-1">Try adjusting your search criteria</p>
        </div>
      )}
    </div>
  );

  // Lead Detail Component
  const LeadDetail = () => (
    <div className="space-y-4">
      {selectedProject ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-6 text-white">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-2xl font-bold">{selectedProject.title}</h2>
                <p className="text-indigo-200 mt-1">{selectedProject.creator}</p>
              </div>
              <button
                onClick={() => setSelectedProject(null)}
                className="p-2 hover:bg-white/10 rounded-lg transition"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex flex-wrap gap-2 mt-4">
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedProject.status)}`}>
                {getStatusLabel(selectedProject.status)}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-white/20">
                {selectedProject.category}
              </span>
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${getPriorityColor(selectedProject.priority)}`}>
                {selectedProject.priority.toUpperCase()} Priority
              </span>
            </div>
          </div>

          {/* Details Grid */}
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-medium text-gray-500 mb-1">Description</h4>
                <p className="text-gray-700 text-sm leading-relaxed">{selectedProject.description}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <InfoItem icon={<Calendar size={16} />} label="Launch Date" value={selectedProject.launchDate} />
                <InfoItem icon={<Calendar size={16} />} label="End Date" value={selectedProject.estimatedEndDate} />
                <InfoItem icon={<Target size={16} />} label="Funding Goal" value={`$${selectedProject.fundingGoal.toLocaleString()}`} />
                <InfoItem icon={<MapPin size={16} />} label="Location" value={selectedProject.creatorLocation} />
              </div>
              <div>
                <h4 className="text-sm font-medium text-gray-500 mb-2">Tags</h4>
                <div className="flex flex-wrap gap-2">
                  {selectedProject.tags.map(tag => (
                    <span key={tag} className="px-2 py-1 bg-indigo-50 text-indigo-600 rounded-md text-xs font-medium">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              {/* Contact Info */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="text-sm font-medium text-gray-700 mb-3">Contact Information</h4>
                <div className="space-y-2">
                  {selectedProject.creatorEmail && (
                    <a href={`mailto:${selectedProject.creatorEmail}`} className="flex items-center gap-2 text-sm text-indigo-600 hover:text-indigo-800">
                      <Mail size={16} />
                      {selectedProject.creatorEmail}
                    </a>
                  )}
                  {selectedProject.socialLinks.twitter && (
                    <a href="#" className="flex items-center gap-2 text-sm text-blue-500 hover:text-blue-700">
                      <Twitter size={16} />
                      {selectedProject.socialLinks.twitter}
                    </a>
                  )}
                  {selectedProject.socialLinks.instagram && (
                    <a href="#" className="flex items-center gap-2 text-sm text-pink-500 hover:text-pink-700">
                      <Instagram size={16} />
                      {selectedProject.socialLinks.instagram}
                    </a>
                  )}
                  {selectedProject.socialLinks.website && (
                    <a href={selectedProject.socialLinks.website} className="flex items-center gap-2 text-sm text-green-600 hover:text-green-800">
                      <Globe size={16} />
                      {selectedProject.socialLinks.website}
                    </a>
                  )}
                </div>
              </div>

              {/* Lead Management */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="text-sm font-medium text-gray-700 mb-3">Lead Management</h4>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-gray-500 mb-1 block">Status</label>
                    <select
                      value={selectedProject.leadStatus}
                      onChange={(e) => updateLeadStatus(selectedProject.id, e.target.value as LeadStatus)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="new">New</option>
                      <option value="researching">Researching</option>
                      <option value="contacted">Contacted</option>
                      <option value="interested">Interested</option>
                      <option value="not_interested">Not Interested</option>
                      <option value="converted">Converted</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 mb-1 block">Priority</label>
                    <div className="flex gap-2">
                      {(['low', 'medium', 'high'] as const).map(p => (
                        <button
                          key={p}
                          onClick={() => updatePriority(selectedProject.id, p)}
                          className={`flex-1 py-2 rounded-lg text-xs font-medium transition ${
                            selectedProject.priority === p 
                              ? p === 'high' ? 'bg-red-500 text-white' : p === 'medium' ? 'bg-yellow-500 text-white' : 'bg-green-500 text-white'
                              : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                          }`}
                        >
                          {p.charAt(0).toUpperCase() + p.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 mb-1 block">Notes</label>
                    <textarea
                      value={selectedProject.notes}
                      onChange={(e) => updateNotes(selectedProject.id, e.target.value)}
                      placeholder="Add notes about this lead..."
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                      rows={3}
                    />
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex gap-2">
                <button className="flex-1 flex items-center justify-center gap-2 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition">
                  <Send size={16} />
                  Send Email
                </button>
                <button className="flex-1 flex items-center justify-center gap-2 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition">
                  <Bookmark size={16} />
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
          <Eye size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500 text-lg">Select a project to view lead details</p>
          <p className="text-gray-400 text-sm mt-1">Click on any project from the projects tab</p>
          <button
            onClick={() => setActiveTab('projects')}
            className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition"
          >
            Browse Projects
          </button>
        </div>
      )}

      {/* All Leads List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Users size={20} className="text-indigo-500" />
          {techOnly ? 'Upcoming Technology Leads' : 'All Upcoming Leads'} ({techLeads.length})
        </h3>
        <div className="space-y-2">
          {techLeads.map(project => (
            <div
              key={project.id}
              onClick={() => setSelectedProject(project)}
              className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition ${
                selectedProject?.id === project.id ? 'bg-indigo-50 border border-indigo-200' : 'hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${getLeadStatusColor(project.leadStatus)}`}></div>
                <div>
                  <p className="font-medium text-gray-800 text-sm">{project.title}</p>
                  <p className="text-xs text-gray-500">{project.creator} • {project.category}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${getPriorityColor(project.priority)}`}>
                  {project.priority}
                </span>
                <span className="text-xs text-gray-400 capitalize">{project.leadStatus.replace('_', ' ')}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
                <Rocket size={20} className="text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-800">Kickstarter Lead Gen</h1>
                <p className="text-xs text-gray-500">{techOnly ? 'Upcoming Technology Projects Tracker' : 'Upcoming Projects Tracker'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={exportToCSV}
                className="hidden md:flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition"
              >
                <FileSpreadsheet size={16} />
                Export
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-1">
            {[
              { id: 'dashboard' as const, label: 'Dashboard', icon: BarChart3 },
              { id: 'projects' as const, label: 'Upcoming Projects', icon: Rocket },
              { id: 'leads' as const, label: 'Lead Manager', icon: Users }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition ${
                  activeTab === tab.id 
                    ? 'border-indigo-500 text-indigo-600' 
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <tab.icon size={18} />
                {tab.label}
                {tab.id === 'projects' && (
                  <span className="px-2 py-0.5 bg-red-100 text-red-600 rounded-full text-xs">
                    {stats.thisWeekLaunches}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'dashboard' && <Dashboard />}
        {activeTab === 'projects' && <ProjectsList />}
        {activeTab === 'leads' && <LeadDetail />}
      </main>
    </div>
  );
}

// Sub-components
function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color: string }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-3xl font-bold text-gray-800 mt-1">{value}</p>
        </div>
        <div className={`w-12 h-12 ${color} rounded-lg flex items-center justify-center text-white`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function PipelineCard({ label, count, color }: { label: string; count: number; color: string }) {
  return (
    <div className={`text-center p-4 rounded-lg ${color}`}>
      <p className="text-2xl font-bold">{count}</p>
      <p className="text-sm font-medium mt-1">{label}</p>
    </div>
  );
}

function ProjectCard({ project, onSelect, getStatusColor, getStatusLabel, getLeadStatusColor, getPriorityColor }: {
  project: KickstarterProject;
  onSelect: () => void;
  getStatusColor: (status: LaunchStatus) => string;
  getStatusLabel: (status: LaunchStatus) => string;
  getLeadStatusColor: (status: LeadStatus) => string;
  getPriorityColor: (priority: string) => string;
}) {
  return (
    <div 
      className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition cursor-pointer"
      onClick={onSelect}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <div className={`w-2.5 h-2.5 rounded-full ${getLeadStatusColor(project.leadStatus)}`}></div>
            <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(project.status)}`}>
              {getStatusLabel(project.status)}
            </span>
            <span className={`px-2 py-0.5 rounded text-xs font-medium ${getPriorityColor(project.priority)}`}>
              {project.priority.toUpperCase()}
            </span>
            {project.earlyBirdPerks && (
              <span className="px-2 py-0.5 bg-amber-50 text-amber-600 rounded text-xs font-medium">
                🐦 Early Bird
              </span>
            )}
          </div>
          <h3 className="text-lg font-semibold text-gray-800">{project.title}</h3>
          <p className="text-sm text-gray-500 mt-1 line-clamp-2">{project.description}</p>
          <div className="flex flex-wrap items-center gap-3 mt-3">
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <Users size={14} />
              {project.creator}
            </span>
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <MapPin size={14} />
              {project.creatorLocation}
            </span>
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <Tag size={14} />
              {project.category}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 mt-3">
            {project.tags.slice(0, 4).map(tag => (
              <span key={tag} className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">
                {tag}
              </span>
            ))}
          </div>
        </div>
        <div className="flex md:flex-col items-center md:items-end gap-3 md:gap-2">
          <div className="text-right">
            <p className="text-lg font-bold text-gray-800">${project.fundingGoal.toLocaleString()}</p>
            <p className="text-xs text-gray-500">Funding Goal</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-medium text-indigo-600">{project.launchDate}</p>
            <p className="text-xs text-gray-500">Launch Date</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-gray-400">{icon}</span>
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className="text-sm font-medium text-gray-700">{value}</p>
      </div>
    </div>
  );
}
