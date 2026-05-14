import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Editor from '@monaco-editor/react';
import { Play, AlertCircle, List, Table as TableIcon, Code, CheckCircle2 } from 'lucide-react';

const CompilerDashboard = () => {
    const [code, setCode] = useState('int a = 10;\nint b = 20;\nint c = a + b * 5;\n\nif (c > 100) {\n    a = a + 1;\n} else {\n    b = b + 1;\n}\n\nwhile (a < 50) {\n    a = a + b;\n}');
    const [results, setResults] = useState(null);
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('tac');

    const handleAnalyze = async () => {
        setLoading(true);
        try {
            const response = await axios.post('http://localhost:5000/api/analyze', { code });
            setResults(response.data);
        } catch (error) {
            console.error('Analysis failed', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[calc(100vh-140px)]">
            {/* Left Panel: Code Editor */}
            <div className="flex flex-col rounded-xl border border-slate-800 bg-slate-900 overflow-hidden shadow-2xl">
                <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800 bg-slate-900/50">
                    <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Source Code (C)</span>
                    <button 
                        onClick={handleAnalyze}
                        disabled={loading}
                        className="flex items-center gap-2 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 transition-colors rounded-md text-sm font-semibold text-white shadow-lg shadow-indigo-900/20"
                    >
                        {loading ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <Play size={16} />}
                        Run Analysis
                    </button>
                </div>
                <div className="flex-grow">
                    <Editor
                        height="100%"
                        defaultLanguage="c"
                        theme="vs-dark"
                        value={code}
                        onChange={(value) => setCode(value)}
                        options={{
                            minimap: { enabled: false },
                            fontSize: 14,
                            padding: { top: 16 },
                            smoothScrolling: true,
                            cursorBlinking: 'smooth',
                        }}
                    />
                </div>
            </div>

            {/* Right Panel: Analysis Output */}
            <div className="flex flex-col rounded-xl border border-slate-800 bg-slate-900 overflow-hidden shadow-2xl">
                <div className="flex border-b border-slate-800 bg-slate-900/50">
                    {[
                        { id: 'tac', label: 'TAC', icon: Code },
                        { id: 'tokens', label: 'Tokens', icon: List },
                        { id: 'symbol', label: 'Symbol Table', icon: TableIcon },
                        { id: 'errors', label: 'Errors', icon: AlertCircle },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 px-6 py-3 text-sm font-medium transition-all border-b-2 ${
                                activeTab === tab.id 
                                ? 'border-indigo-500 text-indigo-400 bg-indigo-500/5' 
                                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                            }`}
                        >
                            <tab.icon size={16} />
                            {tab.label}
                            {tab.id === 'errors' && results?.errors?.length > 0 && (
                                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-500/10 text-[10px] font-bold text-red-500">
                                    {results.errors.length}
                                </span>
                            )}
                        </button>
                    ))}
                </div>

                <div className="flex-grow overflow-auto p-6">
                    {!results && !loading && (
                        <div className="flex flex-col items-center justify-center h-full text-slate-500 gap-4">
                            <Code size={48} className="opacity-20" />
                            <p>Write some C code and click "Run Analysis" to see results</p>
                        </div>
                    )}

                    {results && (
                        <div className="space-y-4">
                            {/* Summary Badges */}
                            <div className="flex gap-4 mb-6">
                                <StatusBadge label="Syntax" status={results.syntaxStatus} />
                                <StatusBadge label="Semantic" status={results.semanticStatus} />
                            </div>

                            {activeTab === 'tac' && (
                                <div className="font-mono text-sm space-y-1 bg-slate-950 p-6 rounded-lg border border-slate-800 shadow-inner">
                                    {results.tac.length > 0 ? (
                                        results.tac.map((line, i) => (
                                            <div key={i} className="flex gap-4">
                                                <span className="text-slate-700 w-4 select-none">{i + 1}</span>
                                                <span className={line.endsWith(':') ? 'text-indigo-400 font-bold' : 'text-emerald-400'}>
                                                    {line}
                                                </span>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="text-slate-600 italic">No TAC generated (check for errors)</div>
                                    )}
                                </div>
                            )}

                            {activeTab === 'tokens' && (
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                    {results.tokens.map((token, i) => (
                                        <div key={i} className="flex flex-col p-3 rounded-lg bg-slate-800/50 border border-slate-700/50">
                                            <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-1">{token.type}</span>
                                            <span className="font-mono text-indigo-300">{token.value}</span>
                                            <span className="text-[10px] text-slate-600 mt-2">Line {token.line}</span>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {activeTab === 'symbol' && (
                                <div className="overflow-hidden rounded-lg border border-slate-800">
                                    <table className="w-full text-left text-sm">
                                        <thead className="bg-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
                                            <tr>
                                                <th className="px-4 py-3">Identifier</th>
                                                <th className="px-4 py-3">Type</th>
                                                <th className="px-4 py-3">Scope</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-800">
                                            {Object.entries(results.symbolTable).map(([name, data]) => (
                                                <tr key={name} className="hover:bg-slate-800/30 transition-colors">
                                                    <td className="px-4 py-3 font-mono text-indigo-400">{name}</td>
                                                    <td className="px-4 py-3">
                                                        <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 text-[10px] font-bold">
                                                            {data.dataType}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-slate-500">Global/Local</td>
                                                </tr>
                                            ))}
                                            {Object.keys(results.symbolTable).length === 0 && (
                                                <tr>
                                                    <td colSpan="3" className="px-4 py-8 text-center text-slate-600 italic">Symbol table is empty</td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {activeTab === 'errors' && (
                                <div className="space-y-3">
                                    {results.errors.length > 0 ? (
                                        results.errors.map((error, i) => (
                                            <div key={i} className="flex gap-3 p-4 rounded-lg bg-red-500/5 border border-red-500/20 text-red-400 text-sm">
                                                <AlertCircle size={18} className="shrink-0" />
                                                <span>{error}</span>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="flex flex-col items-center justify-center py-12 text-emerald-500/50 gap-3">
                                            <CheckCircle2 size={48} />
                                            <p className="font-medium">No errors detected. Perfect!</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const StatusBadge = ({ label, status }) => (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800/50 border border-slate-700">
        <span className="text-[10px] uppercase font-bold text-slate-500">{label}:</span>
        <span className={`text-[10px] font-bold ${status === 'Valid' ? 'text-emerald-500' : status === 'Invalid' ? 'text-red-500' : 'text-amber-500'}`}>
            {status}
        </span>
    </div>
);

export default CompilerDashboard;
