"use client";

import { useEffect, useState } from "react";
import Flipbook from "@/components/Flipbook";
import { Loader2, List } from "lucide-react";
import { useParams } from "next/navigation";
import Header from "@/components/Header";

export default function BookPage() {
    const params = useParams();
    const id = params?.id as string;

    const [loading, setLoading] = useState(true);
    const [book, setBook] = useState<{ title: string, total_pages: number, toc: { title: string, page: number }[] } | null>(null);
    const [showToc, setShowToc] = useState(false);

    useEffect(() => {
        if (!id) return;

        const interval = setInterval(() => {
            fetch("/api/book?id=" + id)
                .then(res => res.json())
                .then(data => {
                    if (data.status === "ready") {
                        setBook(data);
                        setLoading(false);
                        clearInterval(interval);
                    } else if (data.status === "error") {
                        alert("Ошибка обработки файла");
                        clearInterval(interval);
                    }
                })
                .catch(() => { });
        }, 2000);

        return () => clearInterval(interval);
    }, [id]);

    if (loading || !book) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-white gap-6">
                <Header />
                <div className="relative">
                    <div className="absolute inset-0 bg-emerald-500 blur-2xl opacity-20 animate-pulse"></div>
                    <Loader2 className="w-16 h-16 text-emerald-500 animate-spin relative z-10" />
                </div>
                <div className="text-center space-y-2">
                    <p className="text-xl font-black tracking-tight text-white">Приготовьтесь к чтению</p>
                    <p className="text-gray-500 font-medium">Мы оптимизируем ваш PDF для лучшего опыта...</p>
                </div>
            </div>
        );
    }

    return (
        <main className="flex min-h-screen flex-col items-center bg-slate-950 pt-16 pb-4 overflow-hidden">
            <Header />

            <div className="w-full px-6 flex justify-between items-center py-4 mb-2 z-10">
                <div className="flex items-center gap-4">
                    <div className="flex flex-col">
                        <h1 className="text-2xl font-black text-white leading-none mb-1">{book.title}</h1>
                        <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                            <span className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Онлайн просмотр</span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {book.toc && book.toc.length > 0 && (
                        <button
                            onClick={() => setShowToc(!showToc)}
                            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl transition-all text-sm font-bold border ${showToc
                                ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                                : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-white hover:border-gray-700'
                                }`}
                        >
                            <List size={18} />
                            {showToc ? "Закрыть главы" : "Главы книги"}
                        </button>
                    )}
                </div>
            </div>

            <div className="w-full flex-grow flex items-center justify-center relative px-4 min-h-[80vh]">
                <Flipbook bookId={id} totalPages={book.total_pages} toc={book.toc} />

                {/* TOC Sidebar - Modern Style */}
                <div className={`fixed left-0 top-0 h-full w-80 bg-slate-950/95 backdrop-blur-2xl border-r border-gray-800 p-8 z-[60] shadow-2xl transition-all duration-500 ease-in-out transform ${showToc ? 'translate-x-0' : '-translate-x-full'
                    }`}>
                    <div className="flex items-center justify-between mb-10">
                        <h2 className="text-2xl font-black text-white">Главы</h2>
                        <button onClick={() => setShowToc(false)} className="text-gray-500 hover:text-white transition-colors">
                            <List size={24} />
                        </button>
                    </div>

                    <ul className="space-y-2 overflow-y-auto max-h-[calc(100vh-160px)] pr-4 custom-scrollbar">
                        {book.toc?.map((item, i) => (
                            <li key={i}>
                                <button
                                    className="text-left w-full group flex items-baseline justify-between gap-4 p-3 rounded-xl hover:bg-emerald-500/10 transition-all border border-transparent hover:border-emerald-500/20"
                                    onClick={() => {
                                        const event = new CustomEvent('jump-to-page', { detail: item.page - 1 });
                                        window.dispatchEvent(event);
                                        if (window.innerWidth < 1024) setShowToc(false);
                                    }}
                                >
                                    <span className="text-sm font-bold text-gray-400 group-hover:text-emerald-300 transition-colors line-clamp-2">{item.title}</span>
                                    <span className="text-[10px] font-black text-gray-700 group-hover:text-emerald-500/50 uppercase">стр {item.page}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Overlay for mobile when TOC is open */}
                {showToc && (
                    <div
                        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[55] lg:hidden"
                        onClick={() => setShowToc(false)}
                    ></div>
                )}
            </div>
        </main>
    );
}
