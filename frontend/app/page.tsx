"use client";

import { useState } from "react";
import { Upload, Loader2, Book as BookIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";

export default function Home() {
  const [isUploading, setIsUploading] = useState(false);
  const router = useRouter();

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;

    setIsUploading(true);
    const file = e.target.files[0];
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error("Upload failed");

      const data = await res.json();
      router.push("/books/" + data.id);
    } catch (err) {
      console.error(err);
      alert("Что-то пошло не так");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 bg-gradient-to-b from-slate-900 to-slate-950">
      <Header />

      <div className="relative flex flex-col items-center gap-12 text-center mt-16 max-w-4xl w-full">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-emerald-500/10 blur-[120px] rounded-full -z-10 pointer-events-none"></div>

        <div className="space-y-4">
          <h1 className="text-6xl font-black tracking-tight text-white leading-tight">
            Ваши книги в новом <br /> <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">интерактивном</span> формате
          </h1>
          <p className="max-w-[700px] text-gray-400 text-xl mx-auto">
            Загрузите любой PDF файл и мы превратим его в реалистичную интерактивную книгу за считанные секунды.
          </p>
        </div>

        <div className="w-full max-w-md">
          <label className="flex flex-col items-center justify-center w-full h-56 border-2 border-gray-800 border-dashed rounded-[2rem] cursor-pointer bg-gray-900/30 hover:bg-gray-800/50 hover:border-emerald-500/50 transition-all group overflow-hidden relative shadow-2xl">
            <div className="flex flex-col items-center justify-center relative z-10 px-8">
              {isUploading ? (
                <div className="flex flex-col items-center gap-4">
                  <Loader2 className="w-12 h-12 text-emerald-500 animate-spin" />
                  <span className="text-emerald-400 font-bold animate-pulse">Загрузка и обработка...</span>
                </div>
              ) : (
                <>
                  <div className="p-6 bg-emerald-500/10 rounded-3xl mb-4 group-hover:scale-110 transition-transform">
                    <Upload className="w-10 h-10 text-emerald-400" />
                  </div>
                  <p className="text-lg font-bold text-gray-200 mb-1">Выбрать PDF файл</p>
                  <p className="text-sm text-gray-500 text-center">или перетащите его прямо сюда</p>
                </>
              )}
            </div>
            <input type="file" className="hidden" accept=".pdf" onChange={handleFileUpload} disabled={isUploading} />
          </label>
        </div>

        <div className="flex items-center gap-4 text-sm text-gray-600 font-medium">
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
            Бесплатно
          </div>
          <div className="w-1 h-1 rounded-full bg-gray-800"></div>
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
            Быстро
          </div>
          <div className="w-1 h-1 rounded-full bg-gray-800"></div>
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
            Современно
          </div>
        </div>
      </div>
    </main>
  );
}
