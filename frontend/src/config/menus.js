import {
  LayoutDashboard, Briefcase, FileText, Bookmark, User, MessageSquare, Bell, Star,
  Building2, Users, Calendar, BarChart3, ShieldAlert, UserSearch,
} from 'lucide-react';

export const MENUS = {
  SEEKER: [
    ['Dashboard', '', LayoutDashboard],
    ['Find jobs', 'find-jobs', Briefcase],
    ['Applications', 'applications', FileText],
    ['Saved jobs', 'saved-jobs', Bookmark],
    ['Interviews', 'interviews', Calendar],
    ['Messages', 'messages', MessageSquare],
    ['Companies', 'company-reviews', Star],
    ['Notifications', 'notifications', Bell],
    ['Resumes', 'resumes', FileText],
    ['Profile', 'profile', User],
  ],
  RECRUITER: [
    ['Dashboard', '', LayoutDashboard],
    ['Company', 'company', Building2],
    ['Manage jobs', 'manage-jobs', Briefcase],
    ['Applications', 'applications', FileText],
    ['Find candidates', 'candidates', UserSearch],
    ['Interviews', 'interviews', Calendar],
    ['Messages', 'messages', MessageSquare],
    ['Reviews', 'company-reviews', Star],
    ['Notifications', 'notifications', Bell],
    ['Analytics', 'analytics', BarChart3],
  ],
  ADMIN: [
    ['Dashboard', '', LayoutDashboard],
    ['Users', 'users', Users],
    ['Companies', 'companies', Building2],
    ['Jobs', 'jobs', Briefcase],
    ['Categories', 'categories', FileText],
    ['Reports', 'reports', ShieldAlert],
    ['Notifications', 'notifications', Bell],
    ['Analytics', 'analytics', BarChart3],
  ],
};

export const STATS = {
  SEEKER: [
    ['Applications', FileText],
    ['Saved jobs', Bookmark],
    ['Interviews', Calendar],
    ['Messages', MessageSquare],
  ],
  RECRUITER: [
    ['Active jobs', Briefcase],
    ['Applications', FileText],
    ['Shortlisted', Users],
    ['Interviews', Calendar],
  ],
  ADMIN: [
    ['Users', Users],
    ['Companies', Building2],
    ['Jobs', Briefcase],
    ['Reports', ShieldAlert],
  ],
};