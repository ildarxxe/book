"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Loader2, Book as BookIcon, Calendar, FileText, Trash2 } from "lucide-react";
import Header from "@/components/Header";

interface Book {
    id: number;
    title: string;
    total_pages: number;
    status: string;
    created_at: string;
}

export default function LibraryPage() {
    const [books, setBooks] = useState<Book[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchBooks(search);
        }, 300);
        return () => clearTimeout(timer);
    }, [search]);

    const fetchBooks = (query = "") => {
        setLoading(true);
        fetch(`/api/books${query ? "?q=" + encodeURIComponent(query) : ""}`)
            .then((res) => res.json())
            .then((data) => {
                setBooks(data);
                setLoading(false);
            })
            .catch(() => setLoading(false));
    };

    const handleDelete = async (e: React.MouseEvent, id: number) => {
        e.preventDefault();
        e.stopPropagation();

        if (!confirm("Вы уверены, что хотите удалить эту книгу?")) return;

        try {
            const res = await fetch(`/api/book?id=${id}`, {
                method: "DELETE",
            });
            if (res.ok) {
                setBooks(books.filter(b => b.id !== id));
            } else {
                alert("Ошибка при удалении");
            }
        } catch (err) {
            console.error(err);
            alert("Ошибка сети");
        }
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        fetchBooks(search);
    };

    return (
        <main className="flex min-h-screen flex-col items-center bg-slate-950 p-6 pt-24 md:p-12 md:pt-28">
            <Header />
            <div className="w-full max-w-6xl">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
                    <div>
                        <h1 className="text-5xl font-black text-white">
                            Библиотека
                        </h1>
                        <p className="text-gray-500 mt-2 font-medium">Ваша личная коллекция цифровых книг</p>
                    </div>

                    <form onSubmit={handleSearch} className="relative w-full md:w-96">
                        <input
                            type="text"
                            placeholder="Поиск по названию..."
                            className="w-full bg-gray-900/50 border border-gray-800 rounded-2xl py-4 pl-14 pr-4 text-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                        <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-500 w-5 h-5" />
                    </form>
                </div>

                {loading ? (
                    <div className="flex justify-center items-center py-24">
                        <Loader2 className="w-16 h-16 text-emerald-500 animate-spin" />
                    </div>
                ) : books.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                        {books.map((book) => (
                            <div key={book.id} className="relative group">
                                <Link
                                    href={`/books/${book.id}`}
                                    className="block bg-gray-900/40 border border-gray-800 rounded-[2rem] p-8 hover:bg-gray-800/60 hover:border-emerald-500/30 transition-all duration-500 group-hover:-translate-y-2 shadow-xl"
                                >
                                    <div className="flex items-start justify-between mb-6">
                                        <div className="p-4 bg-emerald-500/10 rounded-2xl">
                                            <BookIcon className="w-8 h-8 text-emerald-400" />
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full ${book.status === 'ready' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
                                                }`}>
                                                {book.status === 'ready' ? 'Готово' : 'В обработке'}
                                            </span>
                                        </div>
                                    </div>

                                    <h3 className="text-2xl font-black text-gray-200 mb-4 line-clamp-2 leading-tight group-hover:text-emerald-300 transition-colors">
                                        {book.title}
                                    </h3>

                                    <div className="flex flex-col gap-3 text-sm text-gray-500 font-medium">
                                        <div className="flex items-center gap-3">
                                            <FileText className="w-5 h-5 text-gray-700" />
                                            <span>{book.total_pages} страниц</span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <Calendar className="w-5 h-5 text-gray-700" />
                                            <span>{new Date(book.created_at).toLocaleDateString()}</span>
                                        </div>
                                    </div>

                                    <div className="mt-8 pt-6 border-t border-gray-800/50 flex items-center justify-between">
                                        <span className="text-emerald-400 font-bold group-hover:translate-x-1 transition-transform inline-flex items-center gap-2">
                                            Читать <span className="text-lg">→</span>
                                        </span>
                                    </div>
                                </Link>

                                <button
                                    onClick={(e) => handleDelete(e, book.id)}
                                    className="absolute top-2 right-2 p-2 bg-red-500 hover:bg-red-600 text-white rounded-xl shadow-lg opacity-0 group-hover:opacity-100 transition-all duration-300 z-20"
                                    title="Удалить книгу"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-24 bg-gray-900/20 rounded-[3rem] border-2 border-dashed border-gray-800 flex flex-col items-center">
                        <div className="p-8 bg-gray-800/30 rounded-full mb-6">
                            <BookIcon className="w-16 h-16 text-gray-700 mx-auto" />
                        </div>
                        <h3 className="text-2xl font-black text-gray-400">Книг пока нет</h3>
                        <p className="text-gray-600 mt-2 font-medium max-w-sm">Загрузите свою первую книгу, чтобы начать пользоваться библиотекой</p>
                        <Link href="/" className="mt-8 px-10 py-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-2xl transition-all shadow-lg hover:scale-105 active:scale-95">
                            Загрузить PDF
                        </Link>
                    </div>
                )}
            </div>
        </main>
    );
}
