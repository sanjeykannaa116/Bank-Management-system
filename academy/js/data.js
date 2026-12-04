// Learning roadmap data. Each track has phases; each phase has topics.
// Topic ids must stay stable: saved progress is keyed by them.
const MODULES = [
  { id: "dashboard", name: "Dashboard", ready: true },
  { id: "frontend", name: "Frontend Learning", track: "frontend", ready: true },
  { id: "backend", name: "Backend Learning", track: "backend", ready: true },
  { id: "database", name: "Database Learning", track: "database", ready: true },
  { id: "devops", name: "DevOps Learning", track: "devops", ready: true },
  { id: "cloud", name: "Cloud Computing", track: "cloud", ready: true },
  { id: "playground", name: "Coding Playground", ready: true },
  { id: "challenges", name: "Daily Challenges", ready: true },
  { id: "interview", name: "Interview Preparation", ready: true },
  { id: "dsa", name: "DSA Practice", ready: true },
  { id: "projects", name: "Projects" },
  { id: "progress", name: "Progress Tracker", ready: true },
  { id: "notes", name: "Notes", ready: true },
  { id: "calendar", name: "Learning Calendar" },
  { id: "quiz", name: "Quiz System", ready: true },
  { id: "certs", name: "Certification Tracker" }
];

const TRACKS = {
  frontend: {
    title: "Frontend",
    why: "Frontend is everything the user sees and touches in the browser.",
    phases: [
      ["Phase 1", ["HTML5", "CSS3", "JavaScript", "DOM Manipulation", "Responsive Design"]],
      ["Phase 2", ["jQuery", "Bootstrap", "React"]],
      ["Phase 3", ["TypeScript", "Tailwind CSS", "Angular"]]
    ]
  },
  backend: {
    title: "Backend",
    why: "The backend runs on servers: business logic, APIs and security.",
    phases: [
      ["Phase 1", ["Node.js", "Express.js", "REST APIs", "Authentication"]],
      ["Phase 2", ["Java", "Core Java", "Spring Boot", "Spring Security"]],
      ["Phase 3", ["PHP", "Laravel", "PHP APIs"]]
    ]
  },
  database: {
    title: "Database",
    why: "Databases store and query your application's data reliably.",
    phases: [
      ["Phase 1", ["MySQL", "SQL", "Joins", "Indexes", "Stored Procedures", "Database Design"]],
      ["Phase 2", ["MongoDB", "Collections", "Documents", "Aggregation", "MongoDB Atlas"]],
      ["Phase 3", ["Elasticsearch", "Indexing", "Searching", "Kibana"]]
    ]
  },
  devops: {
    title: "DevOps",
    why: "DevOps automates building, testing, shipping and running software.",
    phases: [
      ["Foundations", ["Linux", "Shell Scripting", "Git and GitHub"]],
      ["Automation", ["Jenkins", "CI/CD", "GitHub Actions"]],
      ["Containers", ["Docker", "Kubernetes", "Nginx"]],
      ["Observability", ["Monitoring", "Grafana", "Prometheus"]]
    ]
  },
  cloud: {
    title: "Cloud Computing",
    why: "Cloud platforms rent you servers, storage and services on demand.",
    phases: [
      ["AWS", ["AWS", "EC2", "S3", "RDS", "Lambda"]],
      ["GCP", ["GCP", "Cloud Functions", "Cloud Scheduler"]]
    ]
  }
};

// Stable id from track + topic name, e.g. "frontend:dom-manipulation".
function topicId(track, name) {
  return track + ":" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

function allTopics() {
  const list = [];
  for (const [track, t] of Object.entries(TRACKS)) {
    for (const [phase, topics] of t.phases) {
      for (const name of topics) list.push({ id: topicId(track, name), track, phase, name });
    }
  }
  return list;
}
