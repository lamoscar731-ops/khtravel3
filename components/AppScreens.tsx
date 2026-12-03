import React, { useMemo, useState } from "react";
import { ArrowRight, CalendarDays, Compass, House, Map, Plus, Search, Sparkles, UserRound } from "lucide-react";
import type { Trip } from "../types";
import { COUNTRY_CITIES } from "../constants";

export type AppPage = "HOME" | "TRIPS" | "EXPLORE" | "PROFILE" | "TRIP_DETAILS";

const copy = {
  EN: {
    adventure: "YOUR NEXT ADVENTURE", discover: "DISCOVER.", upcoming: "UPCOMING JOURNEY", nextTrip: "YOUR NEXT TRIP",
    myTrips: "MY TRIPS", manageTrips: "Manage your upcoming adventures", aiPlanner: "AI PLANNER", planAi: "Plan with AI",
    explore: "EXPLORE", exploreHint: "Explore destinations", newTrip: "NEW TRIP", trips: "TRIPS", profile: "PROFILE",
    viewTrip: "VIEW JOURNEY", noTrips: "No trips yet. Create your first trip to get started.", day: "DAY", days: "DAYS", night: "NIGHT", nights: "NIGHTS",
    upcomingStatus: "UPCOMING", inProgressStatus: "IN PROGRESS", completedStatus: "COMPLETED", plannedStatus: "DATE TBD",
    search: "SEARCH DESTINATIONS", choose: "CHOOSE A DESTINATION", createFor: "PLAN THIS DESTINATION", aiVisual: "TRAVEL INSPIRATION · AI VISUAL",
    profileTitle: "YOUR PROFILE", preferences: "PREFERENCES", language: "LANGUAGE", country: "WEATHER REGION",
    settings: "TRIP DATA & SETTINGS", settingsHint: "Covers, backups, imports and exports", localData: "TRIP DATA IS STORED ON THIS DEVICE UNLESS YOU ENABLE CLOUD SYNC.",
    createTitle: "CREATE A TRIP", destination: "DESTINATION", startDate: "START DATE", create: "CREATE TRIP", cancel: "CANCEL", enterDestination: "ENTER A DESTINATION"
  },
  TC: {
    adventure: "下一段旅程", discover: "探索旅程。", upcoming: "即將出發", nextTrip: "下一個行程",
    myTrips: "我的行程", manageTrips: "管理即將出發的旅程", aiPlanner: "AI 行程規劃", planAi: "用 AI 規劃",
    explore: "探索目的地", exploreHint: "尋找下一個目的地", newTrip: "建立行程", trips: "行程", profile: "個人資料",
    viewTrip: "查看行程", noTrips: "暫時未有行程，建立第一個行程開始使用。", day: "日", days: "日", night: "晚", nights: "晚",
    upcomingStatus: "即將出發", inProgressStatus: "旅途中", completedStatus: "已完成", plannedStatus: "日期未定",
    search: "搜尋目的地", choose: "選擇目的地", createFor: "規劃此目的地", aiVisual: "旅遊靈感 · AI 示意圖",
    profileTitle: "個人資料", preferences: "偏好設定", language: "語言", country: "天氣地區",
    settings: "行程資料與設定", settingsHint: "封面、備份、匯入及匯出", localData: "行程資料預設儲存於此裝置；啟用雲端同步後才會同步至雲端。",
    createTitle: "建立行程", destination: "目的地", startDate: "出發日期", create: "建立行程", cancel: "取消", enterDestination: "輸入目的地"
  }
} as const;

function tripDates(trip: Trip | null, lang: "EN" | "TC", upcoming: boolean) {
  if (!trip) return "";
  const days = Math.max(1, trip.itinerary.length);
  const nights = Math.max(0, days - 1);
  const date = trip.startDate ? new Date(`${trip.startDate}T12:00:00`) : null;
  const year = date && !Number.isNaN(date.getTime()) ? date.getFullYear() : "";
  const dayLabel = lang === "TC" ? "日" : days === 1 ? "DAY" : "DAYS";
  const nightLabel = lang === "TC" ? "晚" : nights === 1 ? "NIGHT" : "NIGHTS";
  return `${lang === "TC" ? (upcoming ? "你的下一個行程" : "已儲存行程") : (upcoming ? "YOUR NEXT TRIP" : "SAVED JOURNEY")}${year ? ` · ${year}` : ""}  /  ${days} ${dayLabel} · ${nights} ${nightLabel}`;
}

const photoStyle = (trip: Trip | null, fallbackImage: string): React.CSSProperties => ({
  backgroundImage: `url("${trip?.coverImage || fallbackImage}")`,
  backgroundSize: "cover",
  backgroundPosition: "center",
});

function getTripCardMeta(trip: Trip, lang: "EN" | "TC") {
  const days = Math.max(1, trip.itinerary.length);
  const nights = Math.max(0, days - 1);
  const parts = trip.startDate?.slice(0, 10).split("-").map(Number) || [];
  const [year, month, day] = parts;
  const validDate = parts.length === 3 && [year, month, day].every(Number.isFinite) && month >= 1 && month <= 12 && day >= 1 && day <= 31;
  const start = validDate ? new Date(year, month - 1, day, 12) : null;
  const end = start ? new Date(start) : null;
  if (end) end.setDate(end.getDate() + days - 1);

  let dateRange = trip.startDate || (lang === "TC" ? "日期未定" : "DATE TBD");
  if (start && end && !Number.isNaN(start.getTime())) {
    const formatDay = (date: Date) => new Intl.DateTimeFormat(lang === "TC" ? "zh-HK" : "en-US", { month: lang === "TC" ? "numeric" : "short", day: "numeric" }).format(date);
    dateRange = lang === "TC"
      ? days === 1
        ? `${start.getFullYear()}年${formatDay(start)}`
        : `${start.getFullYear()}年${formatDay(start)} – ${start.getFullYear() === end.getFullYear() ? formatDay(end) : `${end.getFullYear()}年${formatDay(end)}`}`
      : days === 1
        ? `${formatDay(start)}, ${start.getFullYear()}`
        : start.getFullYear() === end.getFullYear()
          ? `${formatDay(start)} – ${formatDay(end)}, ${end.getFullYear()}`
          : `${formatDay(start)}, ${start.getFullYear()} – ${formatDay(end)}, ${end.getFullYear()}`;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const status = !start || !end
    ? "plannedStatus"
    : today < start
      ? "upcomingStatus"
      : today > end
        ? "completedStatus"
        : "inProgressStatus";

  return { days, nights, dateRange, status };
}

export interface HomeScreenProps {
  trip: Trip | null;
  tripsCount: number;
  fallbackImage: string;
  lang: "EN" | "TC";
  onOpenTrip: (tripId: string) => void;
  onOpenTrips: () => void;
  onOpenExplore: () => void;
  onOpenPlanner: () => void;
  onOpenProfile: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ trip, tripsCount, fallbackImage, lang, onOpenTrip, onOpenTrips, onOpenExplore, onOpenPlanner, onOpenProfile }) => {
  const t = copy[lang];
  const upcoming = Boolean(trip && trip.startDate >= new Date().toISOString().slice(0, 10));
  return (
    <div className="space-y-4 pb-5">
      <div className="flex items-end justify-between pt-2">
        <div><p className="text-[10px] font-medium tracking-[0.18em] text-neutral-500">{t.adventure}</p><h1 className="mt-1 text-[30px] font-semibold leading-none tracking-[-0.04em] text-white">{t.discover}</h1></div>
        <button onClick={onOpenProfile} aria-label={t.profile} className="mb-1 grid h-10 w-10 place-items-center rounded-full border border-neutral-800 text-white"><UserRound size={19} /></button>
      </div>

      <button onClick={() => trip ? onOpenTrip(trip.id) : onOpenTrips()} className="group relative block h-[54vh] min-h-[250px] max-h-[390px] w-full overflow-hidden rounded-[22px] border border-white/10 text-left" style={photoStyle(trip, fallbackImage)}>
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-black/0" />
        {!trip?.coverImage && <span className="absolute bottom-3 left-3 rounded-full border border-white/20 bg-black/50 px-2.5 py-1 text-[9px] font-semibold tracking-wider text-white/80">{t.aiVisual}</span>}
        {trip && <div className="absolute bottom-4 right-4 rounded-full bg-white/15 p-2 text-white backdrop-blur"><ArrowRight size={18} /></div>}
      </button>

      <div className="space-y-1">
        <p className="text-[10px] font-medium tracking-[0.12em] text-neutral-500">{upcoming ? t.upcoming : (lang === "TC" ? "已儲存行程" : "FEATURED JOURNEY")}</p>
        <h2 className="text-[26px] font-semibold leading-tight tracking-[-0.03em] text-white">{trip?.destination || t.myTrips}</h2>
        <p className="text-[11px] tracking-wide text-neutral-400">{trip ? tripDates(trip, lang, upcoming) : t.noTrips}</p>
      </div>

      <button onClick={onOpenTrips} className="flex min-h-[72px] w-full items-center justify-between rounded-2xl border border-white/[0.06] bg-[#171717] px-4 py-3 text-left transition hover:bg-[#202020]">
        <span><span className="block text-sm font-semibold text-white">{t.myTrips} <span className="ml-1 text-xs font-normal text-neutral-500">{tripsCount}</span></span><span className="mt-1 block text-[11px] text-neutral-400">{t.manageTrips}</span></span><ArrowRight size={18} className="text-[#D9B85F]" />
      </button>

      <div className="grid grid-cols-2 gap-3">
        <button onClick={onOpenPlanner} className="min-h-[94px] rounded-2xl border border-white/[0.06] bg-[#171717] p-4 text-left transition hover:bg-[#202020]"><Sparkles size={18} className="mb-2 text-[#D9B85F]" /><span className="block text-sm font-semibold text-white">{t.aiPlanner}</span><span className="mt-1 block text-[10px] text-neutral-400">{t.planAi}</span></button>
        <button onClick={onOpenExplore} className="min-h-[94px] rounded-2xl border border-white/[0.06] bg-[#171717] p-4 text-left transition hover:bg-[#202020]"><Compass size={18} className="mb-2 text-[#D9B85F]" /><span className="block text-sm font-semibold text-white">{t.explore}</span><span className="mt-1 block text-[10px] text-neutral-400">{t.exploreHint}</span></button>
      </div>
    </div>
  );
};

export interface TripsScreenProps {
  trips: Trip[];
  activeTripId: string;
  fallbackImage: string;
  lang: "EN" | "TC";
  onOpenTrip: (tripId: string) => void;
  onCreateTrip: () => void;
}

export const TripsScreen: React.FC<TripsScreenProps> = ({ trips, activeTripId, fallbackImage, lang, onOpenTrip, onCreateTrip }) => {
  const t = copy[lang];
  return (
    <div className="space-y-5 pb-5">
      <div className="flex items-end justify-between pt-2"><div><p className="text-[10px] tracking-[0.16em] text-neutral-500">KH TRAVEL</p><h1 className="mt-1 text-3xl font-semibold tracking-tight text-white">{t.myTrips}</h1></div><button onClick={onCreateTrip} className="flex h-10 items-center gap-2 rounded-full border border-[#D9B85F]/50 px-4 text-xs font-semibold text-[#E2C56F]"><Plus size={15} />{t.newTrip}</button></div>
      {trips.length === 0 ? (
        <button onClick={onCreateTrip} className="grid min-h-52 w-full place-items-center rounded-3xl border border-dashed border-neutral-700 bg-[#111] text-sm text-neutral-300">{t.noTrips}</button>
      ) : (
        <div className="space-y-3">
          {trips.map((trip) => {
            const meta = getTripCardMeta(trip, lang);
            const statusLabel = t[meta.status];
            const selected = trip.id === activeTripId;
            return (
              <button
                key={trip.id}
                onClick={() => onOpenTrip(trip.id)}
                aria-label={`${trip.destination}, ${statusLabel}, ${meta.dateRange}, ${meta.days} ${meta.days === 1 ? t.day : t.days}, ${meta.nights} ${meta.nights === 1 ? t.night : t.nights}`}
                className={`relative flex min-h-44 w-full flex-col justify-between overflow-hidden rounded-3xl border bg-cover bg-center p-4 text-left ${selected ? "border-[#D9B85F]/50 ring-1 ring-[#D9B85F]/20" : "border-white/[0.08]"}`}
                style={photoStyle(trip, fallbackImage)}
              >
                <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/15" />
                <span className="relative flex w-full min-w-0 items-start justify-between gap-2">
                  <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-white/20 bg-black/35 px-2.5 py-1 text-[9px] tracking-wide text-white/85">
                    <CalendarDays size={11} className="shrink-0" />
                    <span className="truncate">{meta.dateRange}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[8px] font-bold tracking-wide ${meta.status === "completedStatus" ? "border border-white/20 bg-black/45 text-white/75" : "bg-[#D9B85F] text-black"}`}>
                    {statusLabel}
                  </span>
                </span>
                <span className="relative flex min-w-0 items-end justify-between gap-2">
                  <span className="min-w-0">
                    <span className="line-clamp-2 block text-xl font-semibold leading-tight tracking-tight text-white" style={{ fontFamily: "inherit" }}>{trip.destination}</span>
                    <span className="mt-1 flex items-center gap-1 text-[10px] tracking-wide text-white/75">
                      {meta.days} {meta.days === 1 ? t.day : t.days} · {meta.nights} {meta.nights === 1 ? t.night : t.nights}
                    </span>
                  </span>
                  {!trip.coverImage && <span className="shrink-0 rounded-full border border-white/20 bg-black/40 px-2 py-1 text-[8px] tracking-wide text-white/75">{t.aiVisual}</span>}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export interface ExploreScreenProps {
  fallbackImage: string;
  lang: "EN" | "TC";
  onCreateForDestination: (destination: string) => void;
}

export const ExploreScreen: React.FC<ExploreScreenProps> = ({ fallbackImage, lang, onCreateForDestination }) => {
  const t = copy[lang];
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("JAPAN");
  const countries = useMemo(() => Object.keys(COUNTRY_CITIES).filter((name) => name !== "OTHERS"), []);
  const filteredCountries = query.trim() ? countries.filter((name) => name.includes(query.trim().toUpperCase()) || COUNTRY_CITIES[name].some((city) => city.includes(query.trim().toUpperCase()))) : countries;
  const selectedCountry = filteredCountries.includes(country) ? country : (filteredCountries[0] || "JAPAN");
  const cities = (COUNTRY_CITIES[selectedCountry] || []).filter((city) => !query.trim() || city.includes(query.trim().toUpperCase()) || selectedCountry.includes(query.trim().toUpperCase()));
  return (
    <div className="space-y-5 pb-5">
      <div className="pt-2"><p className="text-[10px] tracking-[0.16em] text-neutral-500">FIND YOUR NEXT PLACE</p><h1 className="mt-1 text-3xl font-semibold tracking-tight text-white">{t.explore}</h1></div>
      <div className="relative h-48 overflow-hidden rounded-3xl bg-cover bg-center" style={{ backgroundImage: `url("${fallbackImage}")` }}><div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/5"/><span className="absolute bottom-4 left-4"><span className="block text-[9px] tracking-[0.14em] text-white/70">{t.choose}</span><span className="mt-1 block text-2xl font-semibold text-white">JAPAN & BEYOND</span></span><span className="absolute bottom-3 right-3 rounded-full border border-white/20 bg-black/40 px-2 py-1 text-[9px] tracking-wider text-white/70">{t.aiVisual}</span></div>
      <label className="flex h-12 items-center gap-3 rounded-2xl border border-white/10 bg-[#151515] px-4"><Search size={16} className="text-neutral-500"/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} className="w-full bg-transparent text-xs tracking-wide text-white outline-none placeholder:text-neutral-500" /></label>
      <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">{filteredCountries.map((name) => <button key={name} onClick={() => setCountry(name)} className={`shrink-0 rounded-full border px-4 py-2 text-[10px] font-semibold tracking-wide ${selectedCountry === name ? "border-[#D9B85F] bg-[#D9B85F] text-black" : "border-neutral-800 bg-[#151515] text-neutral-300"}`}>{name}</button>)}</div>
      <div className="grid grid-cols-2 gap-3">{cities.map((city, index) => <button key={city} onClick={() => onCreateForDestination(city)} className="group relative flex min-h-32 flex-col justify-end overflow-hidden rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[#272727] to-[#111] p-4 text-left"><span className="absolute right-3 top-3 text-[9px] font-semibold tracking-[0.16em] text-[#D9B85F]">{String(index + 1).padStart(2, "0")}</span><span className="mb-1 text-[8px] font-semibold tracking-wider text-[#D9B85F]">{t.createFor}</span><span className="text-sm font-semibold tracking-wide text-white">{city}</span><span className="mt-1 text-[9px] tracking-wider text-neutral-500">{selectedCountry}</span><span className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#D9B85F]/60 to-transparent opacity-0 transition group-hover:opacity-100"/></button>)}</div>
      {cities.length === 0 && <p className="py-8 text-center text-xs text-neutral-500">{lang === "TC" ? "找不到目的地" : "No destinations found."}</p>}
    </div>
  );
};

export interface ProfileScreenProps {
  lang: "EN" | "TC";
  userFlag: string;
  activeTripName?: string;
  cloudPanel: React.ReactNode;
  onChangeLanguage: (language: "EN" | "TC") => void;
  onSelectCountry: () => void;
  onOpenSettings: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({ lang, userFlag, activeTripName, cloudPanel, onChangeLanguage, onSelectCountry, onOpenSettings }) => {
  const t = copy[lang];
  return (
    <div className="space-y-5 pb-5">
      <div className="flex items-center gap-4 pt-2"><div className="grid h-14 w-14 place-items-center rounded-full border border-[#D9B85F]/30 bg-[#1B1A16] text-[#E2C56F]"><UserRound size={24}/></div><div><p className="text-[10px] tracking-[0.16em] text-neutral-500">KH TRAVEL</p><h1 className="mt-1 text-2xl font-semibold text-white">{t.profileTitle}</h1></div></div>
      <section className="rounded-3xl border border-white/[0.07] bg-[#141414] p-4"><h2 className="mb-4 text-[10px] font-semibold tracking-[0.16em] text-neutral-500">{t.preferences}</h2><div className="flex items-center justify-between gap-3 py-3"><span className="text-xs text-neutral-200">{t.language}</span><div className="flex rounded-full border border-neutral-800 bg-black p-1">{(["EN", "TC"] as const).map((value) => <button key={value} onClick={() => onChangeLanguage(value)} className={`rounded-full px-4 py-1.5 text-[10px] font-bold ${lang === value ? "bg-[#D9B85F] text-black" : "text-neutral-400"}`}>{value === "TC" ? "繁中" : "EN"}</button>)}</div></div><button onClick={onSelectCountry} className="flex w-full items-center justify-between border-t border-white/[0.06] py-3 text-left"><span className="text-xs text-neutral-200">{t.country}</span><span className="text-xl">{userFlag}</span></button></section>
      <section className="rounded-3xl border border-white/[0.07] bg-[#141414] p-4"><h2 className="text-sm font-semibold text-white">{lang === "TC" ? "帳戶與雲端同步" : "ACCOUNT & CLOUD SYNC"}</h2><p className="mt-1 text-[10px] leading-relaxed text-neutral-500">{lang === "TC" ? "登入後可與伴侶共享行程及同步更新。" : "Sign in to share trips and keep changes in sync with your partner."}</p>{activeTripName && <p className="mt-3 rounded-xl bg-black/40 px-3 py-2 text-[10px] text-neutral-400">{lang === "TC" ? "目前選取行程" : "SELECTED TRIP"} · <span className="font-semibold text-white">{activeTripName}</span></p>}{cloudPanel}</section>
      <button onClick={onOpenSettings} className="flex min-h-[72px] w-full items-center justify-between rounded-2xl border border-white/[0.07] bg-[#141414] px-4 text-left"><span><span className="block text-sm font-semibold text-white">{t.settings}</span><span className="mt-1 block text-[10px] text-neutral-500">{t.settingsHint}</span></span><ArrowRight size={17} className="text-[#D9B85F]"/></button>
      <p className="px-1 text-[9px] leading-relaxed tracking-wide text-neutral-600">{t.localData}</p>
    </div>
  );
};

export interface BottomNavigationProps {
  page: AppPage;
  lang: "EN" | "TC";
  onNavigate: (page: AppPage) => void;
  onCreateTrip: () => void;
}

export const BottomNavigation: React.FC<BottomNavigationProps> = ({ page, lang, onNavigate, onCreateTrip }) => {
  const t = copy[lang];
  const nav = [
    { id: "HOME" as const, label: "HOME", icon: <House size={16} /> },
    { id: "TRIPS" as const, label: t.trips.toUpperCase(), icon: <Map size={16} /> },
    { id: "EXPLORE" as const, label: t.explore.toUpperCase(), icon: <Compass size={16} /> },
    { id: "PROFILE" as const, label: t.profile, icon: <UserRound size={16} /> },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-white/[0.12] bg-black/95 pb-[calc(env(safe-area-inset-bottom)+4px)] backdrop-blur-xl"><div className="mx-auto flex h-[60px] max-w-lg items-center justify-around px-1">
      {nav.slice(0, 2).map((item) => <button key={item.id} onClick={() => onNavigate(item.id)} className={`flex min-w-14 flex-col items-center gap-1 ${page === item.id || (item.id === "TRIPS" && page === "TRIP_DETAILS") ? "text-white" : "text-neutral-500"}`}>{item.icon}<span className="text-[8px] font-medium tracking-wider">{item.label}</span></button>)}
      <button onClick={onCreateTrip} aria-label={t.newTrip} className="-mt-5 grid h-12 w-12 place-items-center rounded-full border border-[#F1D783]/40 bg-[#D9B85F] text-black shadow-[0_6px_24px_rgba(217,184,95,0.2)] transition active:scale-95"><Plus size={23}/></button>
      {nav.slice(2).map((item) => <button key={item.id} onClick={() => onNavigate(item.id)} className={`flex min-w-14 flex-col items-center gap-1 ${page === item.id ? "text-white" : "text-neutral-500"}`}>{item.icon}<span className="text-[8px] font-medium tracking-wider">{item.label}</span></button>)}
    </div></nav>
  );
};

export interface CreateTripModalProps {
  open: boolean;
  destination: string;
  startDate: string;
  lang: "EN" | "TC";
  onDestinationChange: (value: string) => void;
  onStartDateChange: (value: string) => void;
  onClose: () => void;
  onCreate: () => void;
}

export const CreateTripModal: React.FC<CreateTripModalProps> = ({ open, destination, startDate, lang, onDestinationChange, onStartDateChange, onClose, onCreate }) => {
  const t = copy[lang];
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/75 p-3 backdrop-blur-sm sm:items-center">
      <form onSubmit={(event) => { event.preventDefault(); onCreate(); }} className="w-full max-w-md space-y-4 rounded-[28px] border border-white/10 bg-[#171717] p-5 pb-[calc(20px+env(safe-area-inset-bottom))] shadow-2xl">
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-neutral-700 sm:hidden" />
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-[0.08em] text-white" style={{ fontFamily: "inherit" }}>{t.createTitle}</h2>
          <button type="button" onClick={onClose} className="text-neutral-500">✕</button>
        </div>
        <label className="block">
          <span className="mb-2 block text-[10px] font-semibold tracking-[0.14em] text-neutral-500">{t.destination}</span>
          <input autoFocus value={destination} onChange={(event) => onDestinationChange(event.target.value.toUpperCase())} placeholder={t.enterDestination} className="h-12 w-full rounded-xl border border-neutral-700 bg-black px-4 text-sm text-white outline-none focus:border-[#D9B85F]" />
        </label>
        <label className="block">
          <span className="mb-2 block text-[10px] font-semibold tracking-[0.14em] text-neutral-500">{t.startDate}</span>
          <input type="date" value={startDate} onChange={(event) => onStartDateChange(event.target.value)} className="h-10 w-full max-w-[260px] rounded-xl border border-neutral-700 bg-black px-4 text-sm text-white [color-scheme:dark]" />
        </label>
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button type="button" onClick={onClose} className="h-12 rounded-xl border border-neutral-700 text-xs font-semibold text-neutral-300">{t.cancel}</button>
          <button type="submit" disabled={!destination.trim()} className="h-12 rounded-xl bg-[#D9B85F] text-xs font-bold text-black disabled:opacity-40">{t.create}</button>
        </div>
      </form>
    </div>
  );
};
