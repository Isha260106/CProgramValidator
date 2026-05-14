import React from 'react';
import CompilerDashboard from './components/CompilerDashboard';

function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <nav className="border-b border-slate-800 bg-slate-900/50 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-white">C</div>
            <h1 className="text-xl font-bold tracking-tight">C-Validator & TAC Generator</h1>
          </div>
          <div className="text-sm text-slate-400">
            MERN Stack Compiler Module
          </div>
        </div>
      </nav>
      <main className="p-6">
        <CompilerDashboard />
      </main>
    </div>
  );
}

export default App;
