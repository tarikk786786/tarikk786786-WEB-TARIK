import { AIModel } from "./modelsData";

export interface ProjectFile {
  name: string;
  content: string;
  path: string;
}

export const PROJECT_TEMPLATES: Record<string, ProjectFile[]> = {
  web_app: [
    { path: 'src/App.tsx', name: 'App.tsx', content: 'import React from "react";\nimport "./App.css";\n\nexport default function App() {\n  return (\n    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-8">\n      <h1 className="text-4xl font-black bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent mb-4">AI Generated Platform</h1>\n      <p className="text-slate-400 max-w-lg text-center leading-relaxed">This core architectural foundation was generated using Tarik IDE Intelligent Multi-Model Engine.</p>\n      <button className="mt-8 px-6 py-2 bg-cyan-500 rounded-full font-bold hover:scale-105 transition-transform shadow-[0_0_20px_rgba(6,182,212,0.4)]">Launch System</button>\n    </div>\n  );\n}' },
    { path: 'src/App.css', name: 'App.css', content: 'body { margin: 0; background: #020617; }' },
    { path: 'package.json', name: 'package.json', content: '{\n  "name": "ai-web-app",\n  "dependencies": {\n    "react": "19.0.0",\n    "react-dom": "19.0.0",\n    "lucide-react": "latest"\n  }\n}' }
  ],
  api_service: [
    { path: 'server.js', name: 'server.js', content: 'const express = require("express");\nconst app = express();\nconst PORT = process.env.PORT || 8080;\n\napp.use(express.json());\n\napp.get("/api/v1/health", (req, res) => {\n  res.json({ status: "active", engine: "Tarik-vNext" });\n});\n\napp.listen(PORT, () => console.log(`API running on port ${PORT}`));' },
    { path: 'api.http', name: 'api.http', content: 'GET http://localhost:8080/api/v1/health' }
  ],
  database_schema: [
    { path: 'schema.sql', name: 'schema.sql', content: 'CREATE TABLE users (\n  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),\n  email TEXT UNIQUE NOT NULL,\n  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()\n);\n\nCREATE TABLE projects (\n  id UUID PRIMARY KEY,\n  user_id UUID REFERENCES users(id),\n  title TEXT NOT NULL\n);' }
  ],
  landing_page: [
    { path: 'index.html', name: 'index.html', content: '<!DOCTYPE html>\n<html lang="en">\n<head>\n    <meta charset="UTF-8">\n    <meta name="viewport" content="width=device-width, initial-scale=1.0">\n    <script src="https://cdn.tailwindcss.com"></script>\n    <title>Next-Gen Vision</title>\n</head>\n<body class="bg-black text-white font-sans">\n    <section class="h-screen flex flex-col items-center justify-center bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-900 via-transparent to-transparent">\n        <h1 class="text-6xl font-black mb-6 tracking-tighter">THE FUTURE IS AI.</h1>\n        <p class="text-xl text-white/40 mb-12 italic">Precision-engineered by Tarik IDE</p>\n        <a href="#" class="px-8 py-4 bg-white text-black font-black uppercase rounded-full">Explore Now</a>\n    </section>\n</body>\n</html>' }
  ]
};

export const generateProjectScaffold = (prompt: string): ProjectFile[] => {
  const p = prompt.toLowerCase();
  if (p.includes("api") || p.includes("backend")) return PROJECT_TEMPLATES.api_service;
  if (p.includes("database") || p.includes("sql") || p.includes("schema")) return PROJECT_TEMPLATES.database_schema;
  if (p.includes("landing") || p.includes("marketing")) return PROJECT_TEMPLATES.landing_page;
  return PROJECT_TEMPLATES.web_app;
};

export const getTaskType = (prompt: string): 'coding' | 'creative' | 'analytical' => {
  const p = prompt.toLowerCase();
  if (p.includes("create") || p.includes("build") || p.includes("code") || p.includes("fix")) return 'coding';
  if (p.includes("image") || p.includes("design") || p.includes("logo")) return 'creative';
  return 'analytical';
};

export const findBestModel = (models: any[], criteria: 'speed' | 'quality' | 'stability'): any => {
  // Logic to auto-select best model
  return models.sort((a, b) => {
    if (criteria === 'speed') return a.latency - b.latency;
    if (criteria === 'quality') {
       const tierWeights: any = { 'S+': 10, 'S': 8, 'A+': 6, 'A': 4, 'B+': 2 };
       return (tierWeights[b.tier] || 0) - (tierWeights[a.tier] || 0);
    }
    return b.stability - a.stability;
  })[0];
};
