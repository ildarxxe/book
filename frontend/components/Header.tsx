"use client";

import Link from "next/link";
import { Book as BookIcon, Home } from "lucide-react";
import { usePathname } from "next/navigation";

export default function Header() {
    const pathname = usePathname();

    return (
        <header className="fixed top-0 left-0 right-0 h-16 bg-slate-950/80 backdrop-blur-md border-b border-gray-800 z-50 flex items-center justify-between px-6">
            <div className="flex items-center gap-6">
                <Link href="/" className="flex items-center gap-2 group">
                    <div className="p-2 bg-emerald-500/10 rounded-lg group-hover:bg-emerald-500/20 transition-colors">
                        <BookIcon className="w-5 h-5 text-emerald-400" />
                    </div>
                    <span className="font-bold text-gray-200 group-hover:text-emerald-300 transition-colors">FlipBook</span>
                </Link>

                <nav className="hidden md:flex items-center gap-4">
                    <Link
                        href="/"
                        className={`text-sm font-medium transition-colors ${pathname === '/' ? 'text-emerald-400' : 'text-gray-400 hover:text-gray-200'}`}
                    >
                        Загрузить
                    </Link>
                    <Link
                        href="/library"
                        className={`text-sm font-medium transition-colors ${pathname === '/library' ? 'text-emerald-400' : 'text-gray-400 hover:text-gray-200'}`}
                    >
                        Библиотека
                    </Link>
                </nav>
            </div>

            <div className="flex items-center gap-2 md:hidden">
                <Link href="/library" className="p-2 text-gray-400 hover:text-emerald-400 transition-colors">
                    <BookIcon className="w-6 h-6" />
                </Link>
            </div>
        </header>
    );
}
