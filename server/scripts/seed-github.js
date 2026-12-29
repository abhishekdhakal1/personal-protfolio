/**
 * Seeds the MongoDB collections from the GitHub-derived content snapshot that
 * powers the public portfolio (client/src/content/github-content.json).
 *
 * Usage (from server/): npm run seed
 * Requires MONGO_URI in server/.env.
 */
const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");

require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const Profile = require("../models/Profile");
const Project = require("../models/Project");
const Skill = require("../models/Skill");

const contentPath = path.join(__dirname, "../../client/src/content/github-content.json");
const content = JSON.parse(fs.readFileSync(contentPath, "utf8"));

const SKILL_CATEGORY_BY_GROUP = {
  Languages: (name) => (["C", "C++"].includes(name) ? "Embedded Systems" : "Web Development"),
  Frontend: () => "Web Development",
  Backend: () => "Web Development",
  "Cloud & DevOps": () => "Cloud & DevOps",
  "Electronics & IoT": (name) => (name === "MQTT" ? "IoT & Networks" : "Embedded Systems"),
};

function buildSkills() {
  const skills = [];
  let order = 0;

  for (const group of content.skillGroups) {
    const resolveCategory = SKILL_CATEGORY_BY_GROUP[group.category];
    if (!resolveCategory) continue;

    group.items.forEach((name, index) => {
      skills.push({
        name,
        category: resolveCategory(name),
        level: Math.max(68, 92 - index * 3),
        icon: "Code",
        description: `${group.category} · sourced from GitHub profile`,
        order: order++,
        visible: true,
      });
    });
  }

  // Current focus areas from the GitHub README
  ["Deep Learning", "Generative AI", "System Design", "TensorFlow"].forEach((name, index) => {
    skills.push({
      name,
      category: "AI & ML",
      level: Math.max(72, 88 - index * 3),
      icon: "Code",
      description: "Current focus · sourced from GitHub profile",
      order: order++,
      visible: true,
    });
  });

  return skills;
}

function buildProjects() {
  return content.repositories.map((repo, index) => ({
    title: repo.title,
    description: repo.description,
    category: repo.dbCategory,
    tags: Array.from(new Set([repo.language, ...repo.stack])).slice(0, 6),
    githubUrl: repo.githubUrl,
    demoUrl: repo.demoUrl || undefined,
    featured: repo.featured,
    status: "Completed",
    order: index,
  }));
}

async function seed() {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is not set in server/.env");
  }

  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 });

  const p = content.profile;

  await Profile.findOneAndUpdate(
    {},
    {
      $set: {
        name: p.name,
        title: p.title,
        bio: p.bio,
        email: p.email,
        phone: p.phone,
        location: p.location,
        profileImage: p.avatarRemote,
        socialLinks: {
          github: p.socialLinks.github,
          linkedin: p.socialLinks.linkedin,
          twitter: "",
        },
        stats: {
          projectsCompleted: p.stats.publicRepos,
          technicalSkills: p.stats.technicalSkills,
          yearsExperience: p.stats.yearsBuilding,
          hoursOfCode: 1200,
        },
        updatedAt: new Date(),
      },
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );

  const skills = buildSkills();
  await Skill.deleteMany({});
  await Skill.insertMany(skills);

  const projects = buildProjects();
  await Project.deleteMany({});
  await Project.insertMany(projects);

  console.log(`Seeded profile for ${p.name}`);
  console.log(`Seeded ${skills.length} skills across GitHub-derived categories`);
  console.log(`Seeded ${projects.length} repositories from github.com/${p.handle}`);

  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error("Seed failed:", error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
