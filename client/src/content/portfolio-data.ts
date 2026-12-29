import content from "./github-content.json";

export interface SocialLinks {
  github: string;
  linkedin: string;
  instagram: string;
  facebook: string;
  email: string;
}

export interface Education {
  institute: string;
  degree: string;
  duration: string;
  note: string;
}

export interface ProfileContent {
  name: string;
  handle: string;
  title: string;
  bio: string;
  githubBio: string;
  location: string;
  email: string;
  phone: string;
  website: string;
  profileImage: string;
  avatarRemote: string;
  socialLinks: SocialLinks;
  motto: string;
  stats: {
    publicRepos: number;
    followers: number;
    languages: number;
    domains: number;
    yearsBuilding: number;
    technicalSkills: number;
  };
  education: Education;
  focus: string[];
}

export interface SkillGroup {
  category: string;
  index: string;
  items: string[];
}

export interface Repository {
  id: string;
  repo: string;
  title: string;
  mark: string;
  description: string;
  language: string;
  stack: string[];
  category: string;
  year: string;
  githubUrl: string;
  demoUrl: string;
  featured: boolean;
  tone: "terracotta" | "peach" | "ink" | "clay" | "sand";
  dbCategory: string;
}

export const profile = content.profile as ProfileContent;
export const skillGroups = content.skillGroups as SkillGroup[];
export const repositories = content.repositories as Repository[];
export const source = content.source;
