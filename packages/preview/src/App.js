import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import { CommitFlow } from "@commitflow/react";
// Read from environment variable (injected by CLI)
const INITIAL_DATA = import.meta.env.VITE_STATS_DATA
    ? JSON.parse(import.meta.env.VITE_STATS_DATA)
    : null;
function App() {
    const [data] = useState(INITIAL_DATA);
    const [darkMode, setDarkMode] = useState(false);
    useEffect(() => {
        // Auto-detect system preference
        const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        setDarkMode(prefersDark);
    }, []);
    useEffect(() => {
        // Apply dark mode to document
        if (darkMode) {
            document.documentElement.classList.add("dark");
        }
        else {
            document.documentElement.classList.remove("dark");
        }
    }, [darkMode]);
    if (!data) {
        return (_jsx("div", { className: "min-h-screen flex items-center justify-center p-4", children: _jsxs("div", { className: "text-center max-w-md animate-fade-in", children: [_jsx("div", { className: "text-6xl mb-4", children: "\u26A0\uFE0F" }), _jsx("h1", { className: "text-2xl font-semibold mb-2", children: "No Data Found" }), _jsx("p", { className: "text-gray-500 dark:text-gray-400 mb-6", children: "No stats data available" }), _jsxs("div", { className: "bg-gray-50 dark:bg-gray-900 rounded-lg p-4 text-left text-sm", children: [_jsx("p", { className: "font-medium mb-2", children: "Generate stats first:" }), _jsxs("code", { className: "block bg-gray-100 dark:bg-gray-800 p-3 rounded text-xs overflow-x-auto", children: ["commitflow --since \"30 days ago\" ", ">", " stats.json"] })] })] }) }));
    }
    return (_jsxs("div", { className: "min-h-screen bg-white dark:bg-gray-950 transition-colors duration-300", children: [_jsx("header", { className: "fixed top-0 left-0 right-0 z-10 bg-white/80 dark:bg-gray-950/80 backdrop-blur-xl border-b border-gray-100 dark:border-gray-800", children: _jsxs("div", { className: "max-w-7xl mx-auto px-6 h-16 flex items-center justify-between", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg" }), _jsx("h1", { className: "text-xl font-semibold tracking-tight", children: "CommitFlow" })] }), _jsxs("div", { className: "flex items-center gap-4", children: [data && (_jsxs("div", { className: "hidden sm:flex items-center gap-6 text-sm text-gray-500 dark:text-gray-400", children: [_jsxs("span", { className: "flex items-center gap-1.5", children: [_jsx("span", { className: "w-2 h-2 bg-green-500 rounded-full" }), data.metadata.totalCommits.toLocaleString(), " commits"] }), _jsxs("span", { className: "flex items-center gap-1.5", children: [_jsx("span", { className: "w-2 h-2 bg-blue-500 rounded-full" }), data.metadata.totalAuthors.toLocaleString(), " authors"] })] })), _jsx("button", { onClick: () => setDarkMode(!darkMode), className: "p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors", "aria-label": "Toggle theme", children: darkMode ? "☀️" : "🌙" })] })] }) }), _jsx("main", { className: "pt-24 pb-16 px-6", children: _jsxs("div", { className: "max-w-7xl mx-auto", children: [_jsxs("div", { className: "text-center mb-16 animate-fade-in", children: [_jsx("h2", { className: "text-4xl sm:text-5xl font-semibold tracking-tight mb-4 bg-gradient-to-r from-gray-900 to-gray-600 dark:from-gray-100 dark:to-gray-400 bg-clip-text text-transparent", children: "Your Code, Visualized" }), _jsxs("p", { className: "text-lg text-gray-500 dark:text-gray-400 max-w-2xl mx-auto", children: [data?.metadata.totalFiles || 0, " files changed by", " ", data?.authors.length || 0, " contributors"] })] }), data && (_jsx("div", { className: "animate-slide-up", children: _jsx(CommitFlow, { data: data, theme: darkMode ? "dark" : "light" }) }))] }) }), _jsx("footer", { className: "fixed bottom-0 left-0 right-0 bg-white/80 dark:bg-gray-950/80 backdrop-blur-xl border-t border-gray-100 dark:border-gray-800", children: _jsxs("div", { className: "max-w-7xl mx-auto px-6 h-12 flex items-center justify-between text-xs text-gray-400", children: [_jsx("span", { children: "Scroll to explore" }), _jsxs("span", { children: ["Generated", " ", data
                                    ? new Date(data.metadata.generatedAt * 1000).toLocaleDateString()
                                    : ""] })] }) })] }));
}
export default App;
