
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ItineraryCard } from './components/ItineraryCard';
import { Utilities } from './components/Utilities';
import { INITIAL_ITINERARY, INITIAL_BUDGET, INITIAL_FLIGHTS, INITIAL_HOTELS, INITIAL_CONTACTS, COUNTRY_CITIES, TRANSLATIONS, EMERGENCY_DATA } from './constants';
import { DayPlan, ItineraryItem, ItemType, BudgetProps, FlightInfo, HotelInfo, EmergencyContact, Currency, Trip, ChecklistItem, AfterPartyRec, SOSContact, Language, ToGoItem, ToBuyItem } from './types';
import { enrichItineraryWithGPT, generatePackingList, parseItineraryText, smartSortItinerary } from './services/aiService';
import { PasteItineraryImport } from './components/PasteItineraryImport';
import { useTravelData } from './hooks/useTravelData';
import { jsonStorage, stringStorage, useLocalStorageState } from './hooks/useLocalStorageState';
import { toDayPlans } from './services/itineraryTextImport';
import { CloudSyncPanel } from './components/CloudSyncPanel';
import { BottomNavigation, CreateTripModal, ExploreScreen, HomeScreen, ProfileScreen, TripsScreen } from './components/AppScreens';
import type { AppPage } from './components/AppScreens';
import { ArrowLeft, Compass, Settings2 } from 'lucide-react';

type TripDetailSection = 'ITINERARY' | 'ESSENTIALS' | 'WALLET';

const FLAGS = ['🇯🇵', '🇰🇷', '🇹🇼', '🇨🇳', '🇭🇰', '🇹🇭', '🇻🇳', '🇸🇬', '🇺🇸', '🇬🇧', '🇪🇺', '🇦🇺', '🇨🇦', '🇫🇷', '🇮🇹', '🇪🇸', '🌍'];

const vibrate = () => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(10); 
    }
};
const showAppAlert = (message: string) => alert(message.toUpperCase());
const confirmAppAction = (message: string) => confirm(message.toUpperCase());

const currentDayDate = (plans: DayPlan[], selectedDay: number) =>
  (plans.find((day) => day.dayId === selectedDay) || plans[0])?.date?.split(' ')[0] || '';

const toLocalISODate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const App: React.FC = () => {
  const [activeScreen, setActiveScreen] = useState<AppPage>(() => Boolean(new URLSearchParams(window.location.search).get('tripInvite') || localStorage.getItem('kuro_pending_trip_invite')) ? 'PROFILE' : 'HOME');
  const [detailSection, setDetailSection] = useState<TripDetailSection>('ITINERARY');
  const [showCreateTrip, setShowCreateTrip] = useState(false);
  const [createDestination, setCreateDestination] = useState('');
  const [createStartDate, setCreateStartDate] = useState(toLocalISODate(new Date()));
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [now, setNow] = useState(new Date());
  const [lang, setLang] = useLocalStorageState<Language>('kuro_lang', 'EN', stringStorage);
  const T = TRANSLATIONS;

  useEffect(() => {
      const timer = setInterval(() => setNow(new Date()), 60000); 
      return () => clearInterval(timer);
  }, []);
  
  const [trips, setTrips] = useLocalStorageState<Trip[]>('kuro_trips', [{
          id: `trip-${Date.now()}`,
          destination: 'TOKYO',
          startDate: '2024-01-01',
          itinerary: INITIAL_ITINERARY,
          flights: INITIAL_FLIGHTS,
          hotels: INITIAL_HOTELS,
          budget: INITIAL_BUDGET,
          contacts: INITIAL_CONTACTS,
          totalBudget: 20000,
          checklist: [],
          toGoList: [],
          notes: '',
          coverImage: ''
      }], jsonStorage);

  const [activeTripId, setActiveTripId] = useLocalStorageState<string>('kuro_active_trip_id', trips[0]?.id || '', stringStorage);

  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [destination, setDestination] = useState<string>('TOKYO');
  const [itinerary, setItinerary] = useState<DayPlan[]>([]);
  const [flights, setFlights] = useState<FlightInfo[]>([]);
  const [hotels, setHotels] = useState<HotelInfo[]>([]);
  const [budget, setBudget] = useState<BudgetProps[]>([]);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [totalBudget, setTotalBudget] = useState<number>(20000);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [toGoList, setToGoList] = useState<ToGoItem[]>([]);
  const [tripNotes, setTripNotes] = useState<string>('');
  const [coverImage, setCoverImage] = useState<string>('');

  const [userFlag, setUserFlag] = useLocalStorageState<string>('kuro_flag', '🇯🇵', stringStorage);

  const travelData = useTravelData(destination, userFlag, currentDayDate(itinerary, selectedDay), lang);
  const exchangeRates = travelData.exchangeRates;

  useEffect(() => {
      const currentTrip = trips.find(t => t.id === activeTripId);
      if (currentTrip) {
          setDestination(currentTrip.destination);
          setItinerary(currentTrip.itinerary);
          setFlights(currentTrip.flights);
          setHotels(currentTrip.hotels);
          setBudget(currentTrip.budget);
          setContacts(currentTrip.contacts);
          setTotalBudget(currentTrip.totalBudget || 20000);
          setChecklist(currentTrip.checklist || []);
          setToGoList(currentTrip.toGoList || []);
          setTripNotes(currentTrip.notes || '');
          setCoverImage(currentTrip.coverImage || '');
          if (selectedDay !== 0 && !currentTrip.itinerary.some(day => day.dayId === selectedDay)) setSelectedDay(currentTrip.itinerary[0]?.dayId || 1);
          setIsSelectMode(false);
          setSelectedItemIds(new Set());
      }
  }, [activeTripId]);

  useEffect(() => {
      setTrips(prevTrips => {
          const newTrips = prevTrips.map(t => {
              if (t.id === activeTripId) {
                  return { 
                      ...t, 
                      destination, 
                      itinerary, 
                      flights, 
                      hotels, 
                      budget, 
                      contacts, 
                      totalBudget, 
                      checklist,
                      toGoList,
                      notes: tripNotes,
                      coverImage
                  };
              }
              return t;
          });
          return newTrips;
      });
  }, [destination, itinerary, flights, hotels, budget, contacts, totalBudget, checklist, toGoList, tripNotes, coverImage]);


  const currentDayPlan = itinerary.find(d => d.dayId === selectedDay) || (itinerary[0] || { dayId: 1, date: 'N/A', items: [] });
  const todayISO = toLocalISODate(now);
  const featuredTrip = [...trips].filter(trip => trip.startDate >= todayISO).sort((a, b) => a.startDate.localeCompare(b.startDate))[0] || trips.find(trip => trip.id === activeTripId) || trips[0] || null;

  const openTrip = (tripId: string) => {
      vibrate();
      setActiveTripId(tripId);
      setDetailSection('ITINERARY');
      setSelectedDay(1);
      setActiveScreen('TRIP_DETAILS');
  };

  const openPlanner = () => {
      setDetailSection('ITINERARY');
      setActiveScreen('TRIP_DETAILS');
  };

  const isLiveItem = (item: ItineraryItem, index: number, items: ItineraryItem[]) => {
      if (!currentDayPlan || selectedDay === 0) return false;
      const dateStr = currentDayPlan.date.split(' ')[0]; 
      const planDate = new Date(dateStr);
      const isSameDate = planDate.getFullYear() === now.getFullYear() &&
                         planDate.getMonth() === now.getMonth() &&
                         planDate.getDate() === now.getDate();
      
      if (!isSameDate) return false;

      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const itemTimeParts = item.time.split(':');
      const itemMinutes = parseInt(itemTimeParts[0]) * 60 + parseInt(itemTimeParts[1]);

      let nextItemMinutes = 24 * 60; 
      if (index < items.length - 1) {
          const nextParts = items[index + 1].time.split(':');
          nextItemMinutes = parseInt(nextParts[0]) * 60 + parseInt(nextParts[1]);
      } else {
          nextItemMinutes = itemMinutes + 120; 
      }

      return currentMinutes >= itemMinutes && currentMinutes < nextItemMinutes;
  };

  const handleCreateTrip = () => {
      vibrate();
      setCreateDestination('');
      setCreateStartDate(toLocalISODate(new Date()));
      setShowCreateTrip(true);
  };

  const handleCreateTripForDestination = (destinationValue: string) => {
      vibrate();
      setCreateDestination(destinationValue);
      setCreateStartDate(toLocalISODate(new Date()));
      setShowCreateTrip(true);
  };

  const confirmCreateTrip = () => {
      const tripDestination = createDestination.trim().toUpperCase();
      if (!tripDestination) return;
      const newTrip: Trip = {
          id: `trip-${Date.now()}`,
          destination: tripDestination,
          startDate: createStartDate,
          itinerary: [{ dayId: 1, date: createStartDate, items: [] }],
          flights: [],
          hotels: [],
          budget: [],
          contacts: [],
          totalBudget: 20000,
          checklist: [],
          toGoList: [],
          notes: '',
          coverImage: ''
      };
      setTrips(prev => [...prev, newTrip]);
      setActiveTripId(newTrip.id);
      setSelectedDay(1);
      setDetailSection('ITINERARY');
      setActiveScreen('TRIP_DETAILS');
      setShowCreateTrip(false);
  };

  const handleDeleteTrip = () => {
      vibrate();
      if (trips.length <= 1) { showAppAlert("You must have at least one trip."); return; }
      if (confirmAppAction("Delete this trip? This cannot be undone.")) {
          const newTrips = trips.filter(t => t.id !== activeTripId);
          setTrips(newTrips);
          setActiveTripId(newTrips[0].id);
          setShowSettings(false);
          setActiveScreen('TRIPS');
      }
  };

  const [showSettings, setShowSettings] = useState(false);
  const [showFlagSelector, setShowFlagSelector] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [showToGoPicker, setShowToGoPicker] = useState(false); 
  const [showDestSelector, setShowDestSelector] = useState(false);
  const [destSearch, setDestSearch] = useState('');

  const [importData, setImportData] = useState('');
  const coverInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const activeTripRecord = trips.find((trip) => trip.id === activeTripId) || null;

  const handleCloudAttach = useCallback((cloudId: string) => {
      setTrips(previous => previous.map(trip => trip.id === activeTripId ? { ...trip, cloudId } : trip));
  }, [activeTripId]);
  const handleCloudJoin = useCallback((joinedTrip: Trip, cloudId: string) => {
      const localId = `shared-${cloudId}`;
      setTrips(previous => previous.some(trip => trip.id === localId) ? previous : [...previous, { ...joinedTrip, id: localId, cloudId }]);
      setActiveTripId(localId);
      setDetailSection('ITINERARY');
      setActiveScreen('TRIP_DETAILS');
      setShowSettings(false);
  }, []);
  const handleCloudReplace = useCallback((cloudTrip: Trip) => {
      const localId = activeTripId;
      const updated = { ...cloudTrip, id: localId, cloudId: cloudTrip.cloudId || activeTripRecord?.cloudId };
      setTrips(previous => previous.map(trip => trip.id === localId ? updated : trip));
      setDestination(updated.destination);
      setItinerary(updated.itinerary);
      setFlights(updated.flights);
      setHotels(updated.hotels);
      setBudget(updated.budget);
      setContacts(updated.contacts);
      setTotalBudget(updated.totalBudget || 20000);
      setChecklist(updated.checklist || []);
      setToGoList(updated.toGoList || []);
      setTripNotes(updated.notes || '');
      setCoverImage(updated.coverImage || '');
      if (selectedDay !== 0 && !updated.itinerary.some(day => day.dayId === selectedDay)) setSelectedDay(updated.itinerary[0]?.dayId || 1);
  }, [activeTripId, activeTripRecord?.cloudId, selectedDay]);
  
  const handleFlagClick = () => { vibrate(); setShowFlagSelector(true); };
  const handleSelectFlag = (flag: string) => { vibrate(); setUserFlag(flag); setShowFlagSelector(false); };

  const handleSelectDestination = (city: string) => {
      vibrate();
      const normalizedCity = city.trim().toUpperCase();
      setDestination(normalizedCity);
      setShowDestSelector(false);
      let foundCountry = '';
      for (const [country, cities] of Object.entries(COUNTRY_CITIES)) {
          if ((cities as string[]).includes(normalizedCity)) {
              foundCountry = country;
              break;
          }
      }
      if (foundCountry && EMERGENCY_DATA[foundCountry]) {
          const staticContacts = EMERGENCY_DATA[foundCountry];
          setContacts(prev => {
              const existingNums = new Set(prev.map(c => c.number));
              const newContacts = staticContacts.filter(c => !existingNums.has(c.number)).map(c => ({
                  id: `sos-${Date.now()}-${Math.random()}`,
                  ...c
              }));
              return [...prev, ...newContacts];
          });
      }
  };

  const handleCoverImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
          const img = new Image();
          img.onload = () => {
              const canvas = document.createElement('canvas');
              const MAX_WIDTH = 600; 
              const scaleSize = MAX_WIDTH / img.width;
              canvas.width = MAX_WIDTH;
              canvas.height = img.height * scaleSize;
              const ctx = canvas.getContext('2d');
              if (ctx) {
                  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                  const dataUrl = canvas.toDataURL('image/jpeg', 0.5);
                  setCoverImage(dataUrl);
              }
          };
          if(event.target?.result) { img.src = event.target.result as string; }
      };
      reader.readAsDataURL(file);
  };

  const handleExport = () => {
      vibrate();
      const currentTrip = trips.find(t => t.id === activeTripId);
      if (!currentTrip) return;
      const jsonStr = JSON.stringify(currentTrip);
      const encoded = btoa(unescape(encodeURIComponent(jsonStr)));
      navigator.clipboard.writeText(encoded).then(() => showAppAlert("Trip code copied!"));
  };

  const handleExportBackup = () => {
      vibrate();
      const backup = { format: 'khtravel-backup', version: 1, exportedAt: new Date().toISOString(), activeTripId, trips };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `khtravel-backup-${toLocalISODate(new Date())}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleRestoreBackup = async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;
      try {
          const data = JSON.parse(await file.text());
          const restoredTrips = data?.format === 'khtravel-backup' ? data.trips : data?.trips;
          if (!Array.isArray(restoredTrips) || !restoredTrips.length || restoredTrips.some((trip: any) => !trip?.id || typeof trip?.destination !== 'string' || !Array.isArray(trip?.itinerary) || trip.itinerary.some((day: any) => !Number.isFinite(day?.dayId) || typeof day?.date !== 'string' || !Array.isArray(day?.items)))) {
              throw new Error(lang === 'TC' ? '備份檔格式無效。' : 'This backup file is not valid.');
          }
          if (!confirmAppAction(lang === 'TC' ? '還原會以備份內容取代這部裝置的所有行程。建議先匯出現有備份。繼續？' : 'Restore will replace all trips on this device. Export a backup first if you want to keep them. Continue?')) return;
          const nextTrips: Trip[] = restoredTrips.map((trip: Trip) => ({
              ...trip,
              flights: Array.isArray(trip.flights) ? trip.flights : [], hotels: Array.isArray(trip.hotels) ? trip.hotels : [], budget: Array.isArray(trip.budget) ? trip.budget : [], contacts: Array.isArray(trip.contacts) ? trip.contacts : [],
              checklist: Array.isArray(trip.checklist) ? trip.checklist : [], toGoList: Array.isArray(trip.toGoList) ? trip.toGoList : [], notes: trip.notes || '', coverImage: trip.coverImage || '',
          }));
          setTrips(nextTrips);
          const restoredActive = nextTrips.find((trip) => trip.id === data.activeTripId) || nextTrips[0];
          setActiveTripId(restoredActive.id);
          setSelectedDay(restoredActive.itinerary[0]?.dayId || 1);
          setShowSettings(false);
          showAppAlert(lang === 'TC' ? '備份已還原。' : 'Backup restored.');
      } catch (error) {
          showAppAlert(error instanceof Error ? error.message : (lang === 'TC' ? '無法讀取備份檔。' : 'Could not read the backup file.'));
      }
  };

  const handleImport = () => {
      vibrate();
      if (!importData) return;
      try {
          const jsonStr = decodeURIComponent(escape(atob(importData)));
          const data = JSON.parse(jsonStr);
          if (!data.itinerary || !data.destination) throw new Error("Invalid");
          const newTrip: Trip = { ...data, id: `trip-imported-${Date.now()}`, destination: data.destination + ' (Imp)' };
          setTrips(prev => [...prev, newTrip]);
          setActiveTripId(newTrip.id);
          setShowSettings(false);
          setImportData('');
          showAppAlert("Imported!");
      } catch (e) { showAppAlert("Invalid code."); }
  };

  const handlePasteItinerary = async (text: string) => {
      try {
          const parsed = await parseItineraryText(text, lang);
          const firstDayId = Math.max(0, ...itinerary.map((day) => day.dayId)) + 1;
          const imported = toDayPlans(parsed, firstDayId);
          if (!imported.length) throw new Error(lang === 'TC' ? '找不到可匯入的行程。' : 'No itinerary stops were found.');
          setItinerary((previous) => [...previous, ...imported]);
          setSelectedDay(imported[0].dayId);
          setActiveScreen('TRIP_DETAILS');
          setShowSettings(false);
          showAppAlert(lang === 'TC' ? `已加入 ${imported.length} 日行程。` : `Added ${imported.length} itinerary day(s).`);
      } catch (error) {
          showAppAlert(error instanceof Error ? error.message : (lang === 'TC' ? '匯入失敗，請再試一次。' : 'Import failed. Please try again.'));
          throw error;
      }
  };

  const handleExportCalendar = () => {
      vibrate();
      let icsContent = "BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//kh.travel//Trip Planner//EN\n";
      let eventCount = 0;
      const escapeIcs = (value: string) => value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
      const addEvent = (summary: string, start: string, end: string, alarm: string, details?: string) => {
          eventCount += 1;
          const icsDate = (value: string) => value.startsWith(';VALUE=DATE:') ? value : `:${value}`;
          icsContent += `BEGIN:VEVENT\nUID:khtravel-${Date.now()}-${eventCount}@khtravel.app\nSUMMARY:${escapeIcs(summary)}\nDTSTART${icsDate(start)}\nDTEND${icsDate(end)}\n`;
          if (details) icsContent += `DESCRIPTION:${escapeIcs(details)}\n`;
          icsContent += `BEGIN:VALARM\nACTION:DISPLAY\nDESCRIPTION:${escapeIcs(summary)}\nTRIGGER:${alarm}\nEND:VALARM\nEND:VEVENT\n`;
      };
      const timedEvent = (date: string, time: string, durationMinutes: number) => {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
          const [year, month, day] = date.split('-').map(Number);
          const [hour, minute] = time.split(':').map(Number);
          if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) return null;
          const start = new Date(year, month - 1, day, hour, minute);
          const end = new Date(start.getTime() + durationMinutes * 60000);
          const format = (value: Date) => `${value.getFullYear()}${String(value.getMonth() + 1).padStart(2, '0')}${String(value.getDate()).padStart(2, '0')}T${String(value.getHours()).padStart(2, '0')}${String(value.getMinutes()).padStart(2, '0')}00`;
          return { start: format(start), end: format(end) };
      };
      itinerary.forEach(day => {
          day.items.forEach(item => {
              if (item.title && item.time) {
                  const event = timedEvent(day.date.split(' ')[0], item.time, 60);
                  if (event) addEvent(item.title, event.start, event.end, '-PT30M', [item.location, item.description].filter(Boolean).join(' · '));
              }
          });
      });
      flights.forEach((flight) => {
          const departure = timedEvent(flight.departureDate, flight.departureTime, 60);
          if (!departure) return;
          const arrivalText = flight.arrivalDate && flight.arrivalTime ? `Arrival: ${flight.arrivalDate} ${flight.arrivalTime} · ${flight.arrivalAirport}` : flight.arrivalAirport;
          addEvent(`FLIGHT ${flight.flightNumber || ''} · ${flight.departureAirport} → ${flight.arrivalAirport}`, departure.start, departure.end, '-PT2H', arrivalText);
      });
      hotels.forEach((hotel) => {
          const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);
          if (validDate(hotel.checkIn)) {
              const nextDay = new Date(`${hotel.checkIn}T00:00:00`);
              nextDay.setDate(nextDay.getDate() + 1);
              const end = `${nextDay.getFullYear()}${String(nextDay.getMonth() + 1).padStart(2, '0')}${String(nextDay.getDate()).padStart(2, '0')}`;
              addEvent(`HOTEL CHECK-IN · ${hotel.name}`, `;VALUE=DATE:${hotel.checkIn.replace(/-/g, '')}`, `;VALUE=DATE:${end}`, '-P1D', hotel.address);
          }
          if (validDate(hotel.checkOut)) {
              const checkout = timedEvent(hotel.checkOut, '09:00', 30);
              if (checkout) addEvent(`HOTEL CHECK-OUT · ${hotel.name}`, checkout.start, checkout.end, '-PT2H', hotel.address);
          }
      });
      icsContent += "END:VCALENDAR";
      const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `trip_${destination}.ics`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };

  const handleCopyText = () => {
      vibrate();
      let text = `✈️ TRIP TO ${destination}\n\n`;
      itinerary.forEach(day => {
          text += `📅 DAY ${day.dayId} (${day.date})\n`;
          day.items.forEach(item => {
              text += `${item.time} ${item.title}\n`;
              if(item.location) text += `📍 ${item.location}\n`;
              text += `\n`;
          });
          text += `----------------\n`;
      });
      navigator.clipboard.writeText(text).then(() => showAppAlert("Itinerary copied to clipboard!"));
  };

  const handleEnrichItinerary = async () => {
    vibrate();
    setIsLoading(true);
    try {
        const itemsBackup = JSON.parse(JSON.stringify(currentDayPlan.items));
        const planToEnrich = { ...currentDayPlan };
        const enrichedPlan = await enrichItineraryWithGPT(planToEnrich, lang);
        enrichedPlan.backupItems = itemsBackup;
        setItinerary(prev => prev.map(day => day.dayId === selectedDay ? enrichedPlan : day));
    } catch (e) {
        console.error("Failed to enrich", e);
        showAppAlert(e instanceof Error ? e.message : "GPT is unavailable. Check your connection and server API settings.");
    } finally {
        setIsLoading(false);
    }
  };

  const handleSmartSort = async () => {
    vibrate();
    if (currentDayPlan.items.length < 2) return;
    setIsLoading(true);
    try {
        const result = await smartSortItinerary(currentDayPlan.items, lang);
        if (result && result.items) {
            setItinerary(prev => prev.map(day => day.dayId === selectedDay ? { ...day, items: result.items } : day));
        }
    } catch (e) {
        console.error("Smart Sort Error:", e);
        showAppAlert(e instanceof Error ? e.message : "GPT sorting failed. Check your connection and server API settings.");
    } finally {
        setIsLoading(false);
    }
  };

  const handleAiChecklist = async () => {
      vibrate();
      setIsLoading(true);
      try {
          const suggestions = await generatePackingList(destination, lang);
          const newItems: ChecklistItem[] = suggestions.map(text => ({ id: `cl-${Date.now()}-${Math.random()}`, text, checked: false }));
          setChecklist(prev => {
              const existingTexts = new Set(prev.map(i => i.text.toLowerCase()));
              const uniqueNew = newItems.filter(i => !existingTexts.has(i.text.toLowerCase()));
              return [...prev, ...uniqueNew];
          });
      } catch (e) { showAppAlert(e instanceof Error ? e.message : "GPT is unavailable. Check your connection and server API settings."); } finally { setIsLoading(false); }
  };

  const handleMapRoute = () => {
      vibrate();
      let validItems = currentDayPlan.items.filter(i => 
          i.location && i.location.trim() !== '' && !i.location.includes('TBD') && !i.location.includes('Location TBD')
      );
      if (isSelectMode && selectedItemIds.size > 0) validItems = validItems.filter(item => selectedItemIds.has(item.id));
      if (validItems.length === 0) { showAppAlert("Select items with locations."); return; }
      if (validItems.length === 1) { const query = encodeURIComponent(validItems[0].location); window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank'); return; }
      const origin = encodeURIComponent(validItems[0].location);
      const destinationLoc = encodeURIComponent(validItems[validItems.length - 1].location);
      const waypoints = validItems.slice(1, -1).slice(0, 9).map(i => encodeURIComponent(i.location)).join('|');
      let url = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destinationLoc}&travelmode=walking`; 
      if (waypoints) url += `&waypoints=${waypoints}`;
      window.open(url, '_blank');
  };

  const sortItems = (items: ItineraryItem[]) => [...items].sort((a, b) => a.time.localeCompare(b.time));
  const handleUpdateItem = (updatedItem: ItineraryItem) => {
    setItinerary(prev => prev.map(day => {
      if (day.dayId !== selectedDay) return day;
      const newItems = day.items.map(item => item.id === updatedItem.id ? updatedItem : item);
      return { ...day, items: sortItems(newItems) };
    }));
  };
  const handleDeleteItem = (itemId: string) => {
    setItinerary(prev => prev.map(day => {
        if (day.dayId !== selectedDay) return day;
        return { ...day, items: day.items.filter(item => item.id !== itemId) };
    }));
  };
  const handleAddItem = () => {
    vibrate();
    const newItem: ItineraryItem = { id: `${selectedDay}-${Date.now()}`, time: '12:00', title: lang === 'TC' ? '新活動' : 'NEW ACTIVITY', location: 'TBD', type: ItemType.SIGHTSEEING, description: '...', navQuery: destination, tags: [] };
    setItinerary(prev => prev.map(day => { if (day.dayId !== selectedDay) return day; const newItems = [...day.items, newItem]; return { ...day, items: sortItems(newItems) }; }));
  };

  const handleAddDay = () => { vibrate(); const newDayId = Math.max(0, ...itinerary.map(day => day.dayId)) + 1; let nextDate = new Date(); if (itinerary.length > 0) { const lastDateStr = itinerary[itinerary.length - 1].date.split(' ')[0]; const lastDate = new Date(`${lastDateStr}T00:00:00`); if (!isNaN(lastDate.getTime())) { lastDate.setDate(lastDate.getDate() + 1); nextDate = lastDate; } } const newDay: DayPlan = { dayId: newDayId, date: toLocalISODate(nextDate), items: [] }; setItinerary(prev => [...prev, newDay]); setSelectedDay(newDayId); };
  const handleDeleteDay = () => { vibrate(); if (itinerary.length <= 1) { showAppAlert("Keep one day."); return; } const remaining = itinerary.filter(d => d.dayId !== selectedDay); setItinerary(remaining); setSelectedDay(remaining[0].dayId); };
  const handleUpdateDayDate = (newDate: string) => setItinerary(prev => prev.map(d => d.dayId === selectedDay ? { ...d, date: newDate } : d));

  const handleAddFlight = () => { vibrate(); setFlights(prev => [...prev, { id: `f-${Date.now()}`, flightNumber: 'FL 000', departureDate: '2024-01-01', departureTime: '00:00', departureAirport: 'DEP', arrivalDate: '2024-01-01', arrivalTime: '00:00', arrivalAirport: 'ARR' }]); };
  const handleUpdateFlight = (u: FlightInfo) => setFlights(prev => prev.map(f => f.id === u.id ? u : f));
  const handleDeleteFlight = (id: string) => setFlights(prev => prev.filter(f => f.id !== id));
  const handleAddHotel = () => { vibrate(); setHotels(prev => [...prev, { id: `h-${Date.now()}`, name: 'New Hotel', address: 'Address', checkIn: '2024-01-01', checkOut: '2024-01-05', bookingRef: '' }]); };
  const handleUpdateHotel = (u: HotelInfo) => setHotels(prev => prev.map(h => h.id === u.id ? h : h));
  const handleDeleteHotel = (id: string) => setHotels(prev => prev.filter(h => h.id !== id));
  const handleAddBudget = () => { vibrate(); setBudget(prev => [...prev, { id: `b-${Date.now()}`, item: 'Expense', cost: 0, category: ItemType.MISC, currency: Currency.JPY, paidBy: 'me' }]); };
  const handleUpdateBudget = (u: BudgetProps) => setBudget(prev => prev.map(b => b.id === u.id ? u : b));
  const handleDeleteBudget = (id: string) => setBudget(prev => prev.filter(b => b.id !== id));
  const handleAddContact = () => { vibrate(); setContacts(prev => [...prev, { id: `c-${Date.now()}`, name: lang === 'TC' ? '緊急聯絡' : 'CONTACT', number: '', note: '' }]); };
  const handleUpdateContact = (u: EmergencyContact) => setContacts(prev => prev.map(c => c.id === u.id ? u : c));
  const handleDeleteContact = (id: string) => setContacts(prev => prev.filter(c => c.id !== id));
  const handleAddChecklist = (text: string) => { vibrate(); setChecklist(prev => [...prev, { id: `cl-${Date.now()}`, text, checked: false }]); };
  const handleToggleChecklist = (id: string) => { vibrate(); setChecklist(prev => prev.map(i => i.id === id ? { ...i, checked: !i.checked } : i)); };
  const handleDeleteChecklist = (id: string) => setChecklist(prev => prev.filter(i => i.id !== id));

  const handleAddToGo = () => {
    vibrate();
    const ni: ToGoItem = { id: `tg-${Date.now()}`, place: '', remarks: '' };
    setToGoList([...toGoList, ni]);
  };

  const [editingToGoId, setEditingToGoId] = useState<string | null>(null);

  const handleImportToGoToDay = (item: ToGoItem) => {
    vibrate();
    const ni: ItineraryItem = { 
        id: `i-tg-${Date.now()}`, 
        time: '12:00', 
        title: item.place.toUpperCase() || 'NEW ACTIVITY', 
        location: item.address || 'LOCATION TBD', 
        type: ItemType.SIGHTSEEING, 
        description: item.remarks, 
        mapsUrl: item.url, 
        navQuery: item.address || item.place || destination 
    };
    setItinerary(prev => prev.map(d => d.dayId === selectedDay ? { ...d, items: sortItems([...d.items, ni]) } : d));
    setShowToGoPicker(false);
  };

  const [isEditingDate, setIsEditingDate] = useState(false);
  const [tempDate, setTempDate] = useState('');
  const startEditingDate = () => { setTempDate(currentDayPlan.date.split(' ')[0]); setIsEditingDate(true); };
  const saveDate = () => { if(tempDate) handleUpdateDayDate(tempDate); setIsEditingDate(false); };
  const getFormattedDate = (dateStr: string) => { if (!dateStr) return "N/A"; const parts = dateStr.split(' ')[0].split('-'); if (parts.length >= 3) return `${parts[1]}/${parts[2]}`; return dateStr; };

  const toggleSelectMode = () => { vibrate(); setIsSelectMode(!isSelectMode); setSelectedItemIds(new Set()); };
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());
  const handleToggleItemSelection = (id: string) => { vibrate(); const newSet = new Set(selectedItemIds); if (newSet.has(id)) newSet.delete(id); else newSet.add(id); setSelectedItemIds(newSet); };

  const normalizedDestinationSearch = destSearch.trim().toUpperCase();
  const hasDestinationMatches = Object.values(COUNTRY_CITIES).some((cities) => cities.some((city) => city.includes(normalizedDestinationSearch)));

  return (
    <div lang={lang === 'EN' ? 'en' : 'zh-Hant'} className="app-shell min-h-screen bg-black pb-[calc(84px+env(safe-area-inset-bottom))] text-neutral-200 font-sans relative">
          <CreateTripModal
              open={showCreateTrip}
              destination={createDestination}
              startDate={createStartDate}
              lang={lang}
              onDestinationChange={setCreateDestination}
              onStartDateChange={setCreateStartDate}
              onClose={() => setShowCreateTrip(false)}
              onCreate={confirmCreateTrip}
          />
          <div className={`fixed inset-0 z-[100] bg-black/75 backdrop-blur-md items-end sm:items-center justify-center p-3 ${showSettings ? 'flex' : 'hidden'}`}>
              <div className="bg-[#171717] border border-white/[0.08] rounded-[28px] p-5 w-full max-w-md shadow-2xl relative overflow-y-auto max-h-[86dvh]">
                  <button onClick={() => setShowSettings(false)} className="absolute top-4 right-4 text-neutral-500 hover:text-white">✕</button>
                  <h3 className="text-lg font-bold text-white mb-6 uppercase tracking-wider text-center">{T.SETTINGS[lang]}</h3>
                  
                  <div className="space-y-6 mt-4">
                      <div>
                          <h4 className="text-[10px] text-neutral-500 font-bold uppercase mb-2">{T.TRIP_COVER[lang]}</h4>
                          <div className="flex gap-2 h-10">
                              {coverImage.startsWith('data:') ? (
                                  <div className="flex-1 bg-neutral-800 border border-neutral-700 rounded-lg px-3 flex justify-between items-center">
                                      <span className="text-xs text-green-400 font-mono">Image Uploaded</span>
                                      <button onClick={() => setCoverImage('')} className="text-neutral-500 hover:text-white">✕</button>
                                  </div>
                              ) : (
                                  <input 
                                    value={coverImage} 
                                    onChange={(e) => setCoverImage(e.target.value)} 
                                    placeholder="URL..." 
                                    className="flex-1 bg-black border border-neutral-700 rounded-lg px-3 text-xs text-white placeholder-neutral-600 focus:border-white outline-none h-full" 
                                  />
                              )}
                              <button 
                                onClick={() => coverInputRef.current?.click()} 
                                className="bg-neutral-800 border border-neutral-700 text-white px-4 rounded-lg text-[10px] font-bold whitespace-nowrap h-full flex items-center justify-center"
                              >
                                  {T.UPLOAD[lang]}
                              </button>
                              <input type="file" ref={coverInputRef} className="hidden" accept="image/*" onChange={handleCoverImageUpload} />
                          </div>
                      </div>

                      <div>
                          <h4 className="text-[10px] text-neutral-500 font-bold uppercase mb-2">{lang === 'TC' ? '備份與還原' : 'BACKUP & RESTORE'}</h4>
                          <div className="grid grid-cols-2 gap-2 mb-4">
                              <button onClick={handleExportBackup} className="min-h-11 bg-neutral-800 border border-neutral-700 text-neutral-300 py-2 rounded-lg text-[10px] font-bold hover:bg-neutral-700 uppercase">{lang === 'TC' ? '下載完整備份' : 'DOWNLOAD BACKUP'}</button>
                              <button onClick={() => backupInputRef.current?.click()} className="min-h-11 bg-neutral-800 border border-neutral-700 text-neutral-300 py-2 rounded-lg text-[10px] font-bold hover:bg-neutral-700 uppercase">{lang === 'TC' ? '還原備份檔' : 'RESTORE BACKUP'}</button>
                              <input ref={backupInputRef} type="file" accept="application/json,.json" className="hidden" onChange={handleRestoreBackup} />
                          </div>
                          <button onClick={handleExport} className="w-full bg-[#D9B85F] text-black py-3 rounded-xl text-xs font-bold mb-4 active:scale-95 transition-transform flex items-center justify-center gap-2 uppercase"><span>📋 {T.COPY_CODE[lang]}</span></button>
                          <div className="relative mb-4 h-10">
                              <input value={importData} onChange={(e) => setImportData(e.target.value)} placeholder="Paste code..." className="w-full h-full bg-black border border-neutral-700 rounded-lg px-3 text-xs text-white placeholder-neutral-600 focus:border-white outline-none pr-16" />
                              <button onClick={handleImport} disabled={!importData} className="absolute right-1 top-1 bottom-1 bg-neutral-800 text-white px-3 rounded-lg text-[10px] font-bold disabled:opacity-50 hover:bg-neutral-700 flex items-center">{T.LOAD[lang]}</button>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                              <button onClick={handleExportCalendar} className="bg-neutral-800 border border-neutral-700 text-neutral-300 py-2 rounded-lg text-[10px] font-bold hover:bg-neutral-700 uppercase flex flex-col items-center gap-1"><span>📅 {T.EXPORT_ICS[lang]}</span></button>
                              <button onClick={handleCopyText} className="bg-neutral-800 border border-neutral-700 text-neutral-300 py-2 rounded-lg text-[10px] font-bold hover:bg-neutral-700 uppercase flex flex-col items-center gap-1"><span>📝 {T.COPY_TEXT[lang]}</span></button>
                          </div>
                          <PasteItineraryImport lang={lang} onImport={handlePasteItinerary} />
                      </div>
                      
                      <div className="border-t border-neutral-800 pt-4 mt-4">
                        <h4 className="text-[10px] text-red-500 font-bold uppercase mb-2">{T.DANGER_ZONE[lang]}</h4>
                        <button onClick={handleDeleteTrip} className="w-full border border-red-900/50 bg-red-950/20 text-red-400 py-3 rounded-lg text-xs font-bold hover:bg-red-900/40 uppercase transition-colors">🗑️ {T.DELETE_TRIP[lang]}</button>
                      </div>
                  </div>
              </div>
          </div>

      {showToGoPicker && (
          <div className="fixed inset-0 z-[400] bg-black/95 backdrop-blur-2xl flex flex-col p-8 animate-fade-in">
              <div className="flex justify-between items-center mb-10 pt-[calc(env(safe-area-inset-top)+20px)]">
                  <h3 className="text-xl font-bold uppercase tracking-tight text-white">{T.TOGO[lang]}</h3>
                  <button onClick={() => setShowToGoPicker(false)} className="text-2xl text-neutral-500 hover:text-white">✕</button>
              </div>
              <div className="flex-1 overflow-y-auto no-scrollbar space-y-4 pb-20">
                  {toGoList.length === 0 ? (
                      <div className="text-center py-20 text-neutral-700 uppercase font-bold tracking-widest text-xs">No items in list</div>
                  ) : (
                      toGoList.map(item => (
                          <div key={item.id} onClick={() => handleImportToGoToDay(item)} className="bg-neutral-900 border border-neutral-800 rounded-xl p-5 active:bg-white active:text-black transition-all cursor-pointer group">
                              <h4 className="text-sm font-bold uppercase text-inherit">{item.place || 'UNNAMED PLACE'}</h4>
                              {item.remarks && <p className="text-[9px] text-neutral-500 uppercase tracking-wide mt-1 line-clamp-2">{item.remarks}</p>}
                          </div>
                      ))
                  )}
              </div>
          </div>
      )}

      {activeScreen === 'TRIP_DETAILS' && <header className="fixed top-0 z-50 w-full border-b border-white/[0.08] bg-black/90 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="mx-auto mt-1 flex max-w-lg items-center gap-3 px-4 py-3">
          <button onClick={() => setActiveScreen('TRIPS')} aria-label="Back to trips" className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/10 text-neutral-300"><ArrowLeft size={17}/></button>
          <button onClick={() => { vibrate(); setShowDestSelector(true); }} className="min-w-0 flex-1 text-left">
             <span className="block text-[9px] font-medium tracking-[0.16em] text-neutral-500">{T.TRIP_TO[lang]}</span>
             <span className="mt-0.5 block truncate text-base font-semibold tracking-wide text-white">{destination} <span className="text-[9px] text-[#D9B85F]">⌄</span></span>
          </button>
          <button onClick={() => { vibrate(); setShowNotes(true); }} aria-label={T.QUICK_NOTES[lang]} className="grid h-9 w-9 place-items-center rounded-full border border-white/10 text-neutral-300"><span className="text-sm">▤</span></button>
          <button onClick={() => setShowSettings(true)} aria-label={T.SETTINGS[lang]} className="grid h-9 w-9 place-items-center rounded-full border border-white/10 text-neutral-300"><Settings2 size={16}/></button>
        </div>
        {detailSection === 'ITINERARY' && <div className="flex items-center gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none]">
          <button onClick={() => { vibrate(); setSelectedDay(0); }} className={`flex min-h-10 min-w-12 flex-col items-center justify-center rounded-xl border px-2 ${selectedDay === 0 ? 'border-[#D9B85F] bg-[#D9B85F] text-black' : 'border-neutral-800 bg-[#151515] text-[#D9B85F]'}`}><span className="text-[8px] font-bold tracking-wider">TO GO</span></button>
          {itinerary.map(day => <button key={day.dayId} onClick={() => { vibrate(); setSelectedDay(day.dayId); }} className={`flex min-h-10 min-w-12 flex-col items-center justify-center rounded-xl border px-2 ${selectedDay === day.dayId ? 'border-[#D9B85F] bg-[#D9B85F] text-black' : 'border-neutral-800 bg-[#151515] text-neutral-400'}`}><span className="text-[8px] font-semibold tracking-wider">{T.DAY[lang]} {day.dayId}</span><span className="text-[10px] font-mono">{getFormattedDate(day.date)}</span></button>)}
          <button onClick={handleAddDay} aria-label="Add day" className="grid h-10 min-w-10 place-items-center rounded-xl border border-dashed border-neutral-700 text-[#D9B85F]"><span className="text-base font-bold">+</span></button>
        </div>}
        <div className="mx-auto flex max-w-lg gap-2 px-4 pb-3">
          {([['ITINERARY', lang === 'TC' ? '行程' : 'ITINERARY'], ['ESSENTIALS', lang === 'TC' ? '旅程資料' : 'ESSENTIALS'], ['WALLET', lang === 'TC' ? '預算' : 'WALLET']] as const).map(([section, label]) => <button key={section} onClick={() => { setDetailSection(section); if (section === 'ITINERARY' && selectedDay === 0) setSelectedDay(itinerary[0]?.dayId || 1); }} className={`flex-1 rounded-full py-2 text-[9px] font-semibold tracking-[0.12em] transition ${detailSection === section ? 'bg-[#D9B85F] text-black' : 'border border-white/[0.08] bg-[#141414] text-neutral-400'}`}>{label}</button>)}
        </div>
      </header>}

      <main className={`mx-auto w-full max-w-lg px-4 ${activeScreen !== 'TRIP_DETAILS' ? 'pt-2' : detailSection === 'ITINERARY' ? 'pt-[190px]' : 'pt-[142px]'}`}>
        {activeScreen === 'HOME' && <HomeScreen trip={featuredTrip} tripsCount={trips.length} fallbackImage="/images/japan-alpine-lake.webp" lang={lang} onOpenTrip={openTrip} onOpenTrips={() => setActiveScreen('TRIPS')} onOpenExplore={() => setActiveScreen('EXPLORE')} onOpenPlanner={openPlanner} onOpenProfile={() => setActiveScreen('PROFILE')} />}
        {activeScreen === 'TRIPS' && <TripsScreen trips={trips} activeTripId={activeTripId} fallbackImage="/images/japan-alpine-lake.webp" lang={lang} onOpenTrip={openTrip} onCreateTrip={handleCreateTrip} />}
        {activeScreen === 'EXPLORE' && <ExploreScreen fallbackImage="/images/japan-alpine-lake.webp" lang={lang} onCreateForDestination={handleCreateTripForDestination} />}
        <div className={activeScreen === 'PROFILE' ? '' : 'hidden'}>
            <ProfileScreen lang={lang} userFlag={userFlag} activeTripName={activeTripRecord?.destination} onChangeLanguage={setLang} onSelectCountry={handleFlagClick} onOpenSettings={() => setShowSettings(true)} cloudPanel={<CloudSyncPanel trip={activeTripRecord} lang={lang} onAttach={handleCloudAttach} onJoin={handleCloudJoin} onReplace={handleCloudReplace} />} />
        </div>
        {activeScreen === 'TRIP_DETAILS' && detailSection === 'ITINERARY' && (
            selectedDay === 0 ? (
                <div className="animate-fade-in space-y-6 pb-20">
                    <div className="flex justify-between items-end mb-2">
                        <div>
                            <h2 className="text-white text-lg font-bold uppercase tracking-tight">{T.TOGO[lang]}</h2>
                            <p className="text-[9px] text-neutral-500 uppercase">Save spots for later</p>
                        </div>
                        <button onClick={handleAddToGo} className="text-[10px] font-bold text-neutral-400 border-b border-neutral-700 pb-0.5 uppercase">+ New Idea</button>
                    </div>
                    <div className="space-y-4">
                        {toGoList.map(item => {
                            const isEditing = editingToGoId === item.id;
                            return (
                                <div key={item.id} className="bg-neutral-950 border border-neutral-900 rounded-2xl p-4 relative transition-all group hover:border-neutral-800">
                                    <button onClick={() => { vibrate(); setToGoList(toGoList.filter(i => i.id !== item.id)); }} className="absolute top-3 right-10 text-neutral-800 hover:text-red-500 text-xs p-1">✕</button>
                                    {!isEditing && (
                                        <button onClick={(e) => { e.stopPropagation(); setEditingToGoId(item.id); }} className="absolute top-3 right-3 p-1.5 text-neutral-800 hover:text-white transition-colors">
                                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>
                                        </button>
                                    )}
                                    {isEditing ? (
                                        <div className="space-y-3 animate-fade-in">
                                            <input autoFocus className="w-full bg-transparent border-b border-neutral-800 text-white font-bold text-sm uppercase outline-none" value={item.place} onChange={e => setToGoList(toGoList.map(i => i.id === item.id ? {...i, place: e.target.value.toUpperCase()} : i))} />
                                            <textarea className="w-full bg-transparent border-b border-neutral-800 text-neutral-400 text-[10px] outline-none resize-none" rows={2} value={item.remarks} onChange={e => setToGoList(toGoList.map(i => i.id === item.id ? {...i, remarks: e.target.value} : i))} />
                                            <button onClick={() => setEditingToGoId(null)} className="w-full bg-white text-black py-2 rounded-lg text-[10px] font-bold uppercase mt-2">Done</button>
                                        </div>
                                    ) : (
                                        <div onClick={() => setEditingToGoId(item.id)}>
                                            <h3 className="text-sm font-bold text-white uppercase tracking-tight">{item.place || 'UNNAMED PLACE'}</h3>
                                            {item.remarks && <p className="text-[9px] text-neutral-600 truncate mt-1">{item.remarks}</p>}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : (
                <>
                    <div className="flex flex-col mb-3">
                        <div className="flex justify-between items-start">
                            <div className="flex-1">
                                <div className="flex items-center gap-2">
                    <h2 className="app-primary-heading">{T.ITINERARY[lang]}</h2>
                                    {isEditingDate ? (
                                        <div className="flex items-center gap-1">
                                            <input type="date" className="bg-neutral-800 text-[10px] text-white p-1 rounded border border-neutral-700 outline-none w-[100px] [color-scheme:dark]" value={tempDate} onChange={e => setTempDate(e.target.value)} />
                                            <button onClick={saveDate} className="bg-white text-black text-[10px] font-bold px-2 py-0.5 rounded">OK</button>
                                        </div>
                                    ) : (
                                        <button onClick={startEditingDate} className="flex items-center gap-1 bg-neutral-900/50 border border-neutral-800 px-2 py-0.5 rounded hover:border-neutral-600 transition-colors group">
                                            <span className="font-mono text-[10px] text-neutral-400">{currentDayPlan.date.split(' ')[0]}</span> 
                                            <span className="text-neutral-600 text-[8px] group-hover:text-white transition-colors">✎</span>
                                        </button>
                                    )}
                                </div>
                                {itinerary.length > 1 && (<button onClick={handleDeleteDay} className="mt-1 text-[9px] text-red-900 hover:text-red-500 transition-colors flex items-center gap-1 uppercase">🗑️ {T.DELETE[lang]} Day</button>)}
                            </div>
                        </div>
                        {travelData.forecast && travelData.forecast.items.length > 0 && (
                            <div className="mt-3 flex overflow-x-auto no-scrollbar gap-2 pb-1 bg-neutral-950/40 p-2 rounded-xl border border-neutral-900">
                                {travelData.forecast.items.map((f, i) => (
                                    <div key={i} className="min-w-[60px] bg-neutral-900 border border-neutral-800 rounded-lg p-2 flex flex-col items-center">
                                        <span className="text-[9px] text-neutral-500 font-bold font-mono">{f.date}</span>
                                        <span className="text-lg my-1">{f.icon}</span>
                                        <span className="text-[10px] font-black text-neutral-200">{f.temp}</span>
                                    </div>
                                ))}
                                <div className="self-end shrink-0 pb-1 text-[8px] text-neutral-600">{travelData.forecast.location} · <a href={travelData.forecast.sourceUrl} target="_blank" rel="noreferrer" className="underline">Open-Meteo</a></div>
                            </div>
                        )}
                        {(currentDayPlan.paceAnalysis || currentDayPlan.logicWarning) && (
                            <div className="mt-2 flex gap-2 flex-wrap">
                                {currentDayPlan.paceAnalysis && <span className="text-[10px] bg-neutral-800 text-neutral-300 px-3 py-1 rounded-full border border-neutral-700 font-bold uppercase tracking-tighter">{currentDayPlan.paceAnalysis}</span>}
                                {currentDayPlan.logicWarning && <span className="text-[10px] bg-red-950/30 text-red-400 px-3 py-1 rounded-full border border-red-900/30 font-bold">⚠️ {currentDayPlan.logicWarning}</span>}
                            </div>
                        )}
                    </div>

                    <div className="flex gap-2 mb-4">
                        <button onClick={toggleSelectMode} aria-label="Select itinerary items" className={`w-11 min-h-11 flex items-center justify-center rounded-lg border transition-all ${isSelectMode ? 'bg-white text-black border-white' : 'bg-neutral-900 text-neutral-500 border-neutral-800 hover:border-neutral-600'}`}>
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                        </button>
                        <button onClick={handleMapRoute} className="flex-1 min-h-11 bg-[#D9B85F] border border-[#E9CC78] text-black py-2 rounded-xl flex items-center justify-center gap-2 text-[10px] font-bold hover:bg-[#E5C96F] transition-all uppercase">
                            🗺️ {T.MAP_ROUTE[lang]} {isSelectMode && selectedItemIds.size > 0 ? `(${selectedItemIds.size})` : ''}
                        </button>
                        <button onClick={handleEnrichItinerary} disabled={isLoading} className="flex-1 min-h-11 bg-[#181713] border border-[#D9B85F]/40 text-[#E2C56F] py-2 rounded-xl flex items-center justify-center gap-2 text-[10px] font-bold hover:border-[#D9B85F] transition-all shadow-glow">
                            {isLoading ? <span className="animate-pulse">Thinking...</span> : <span>✨ [GPT]</span>}
                        </button>
                        <button onClick={handleSmartSort} aria-label="Sort itinerary" disabled={isLoading} className={`w-11 min-h-11 bg-neutral-900 border border-neutral-800 text-neutral-400 py-2 rounded-lg flex items-center justify-center transition-all ${isLoading ? 'animate-pulse opacity-50' : ''}`}>
                             <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/></svg>
                        </button>
                    </div>
                    <p className="-mt-3 mb-4 px-1 text-[9px] leading-relaxed text-neutral-600 uppercase tracking-wide">
                        {lang === 'TC' ? 'GPT 內容屬建議；出發前請自行確認營業時間、交通及預訂資料。' : 'GPT OUTPUT IS A SUGGESTION. VERIFY HOURS, ROUTES AND BOOKINGS BEFORE YOU GO.'}
                    </p>

                    <div className="relative pl-0.5">
                        {currentDayPlan.items.map((item, index) => (
                            <React.Fragment key={item.id}>
                                <ItineraryCard 
                                    item={item} 
                                    isLast={index === currentDayPlan.items.length - 1} 
                                    onSave={handleUpdateItem} 
                                    onDelete={handleDeleteItem} 
                                    isSelectMode={isSelectMode}
                                    isSelected={selectedItemIds.has(item.id)}
                                    onSelect={handleToggleItemSelection}
                                    isActive={isLiveItem(item, index, currentDayPlan.items)}
                                    lang={lang}
                                />
                                {item.transitInfo && index < currentDayPlan.items.length - 1 && (
                                    <div className="ml-10 mb-4 -mt-2 animate-fade-in flex items-center gap-2">
                                        <div className="w-[1.5px] h-4 bg-neutral-800 ml-[5px]"></div>
                                        <div className="bg-neutral-900/80 px-3 py-1 rounded-full border border-neutral-800 shadow-sm backdrop-blur-sm">
                                            <span className="text-[9px] font-black text-neutral-300 uppercase tracking-widest">{item.transitInfo}</span>
                                        </div>
                                    </div>
                                )}
                            </React.Fragment>
                        ))}
                        <div className="flex gap-2 mb-4 mt-2 relative">
                            <div className="absolute left-[13px] top-0 bottom-8 w-[2px] bg-gradient-to-b from-neutral-800 to-transparent z-0"></div>
                            <div className="flex-1 flex gap-2">
                                <button onClick={handleAddItem} className="flex-1 h-12 border border-dashed border-neutral-800 rounded-xl flex items-center justify-center text-neutral-500 hover:text-neutral-300 transition-all uppercase text-[10px] font-black tracking-widest">+ {T.ADD_ACTIVITY[lang]}</button>
                                <button onClick={() => { vibrate(); setShowToGoPicker(true); }} className="flex-1 h-12 border border-dashed border-neutral-800 rounded-xl flex items-center justify-center text-neutral-500 hover:text-white transition-all uppercase text-[10px] font-black tracking-widest">{T.IMPORT_TOGO[lang]}</button>
                            </div>
                        </div>
                    </div>
                </>
            )
        )}
        {activeScreen === 'TRIP_DETAILS' && detailSection !== 'ITINERARY' && (
            <>
                 <h2 className="mb-4 pt-1 text-2xl font-semibold tracking-tight text-white">{detailSection === 'ESSENTIALS' ? (lang === 'TC' ? '旅程資料' : 'ESSENTIALS') : (lang === 'TC' ? '預算與清單' : 'WALLET & LISTS')}</h2>
                 <Utilities 
                    section={detailSection === 'ESSENTIALS' ? 'ESSENTIALS' : 'WALLET'}
                    budget={budget} flights={flights} hotels={hotels} contacts={contacts} checklist={checklist} totalBudget={totalBudget} rates={exchangeRates} exchangeRateDate={travelData.exchangeRateDate}
                    onUpdateFlight={handleUpdateFlight} onUpdateHotel={handleUpdateHotel} onAddFlight={handleAddFlight} onAddHotel={handleAddHotel} onDeleteFlight={handleDeleteFlight} onDeleteHotel={handleDeleteHotel} onAddBudget={handleAddBudget} onUpdateBudget={handleUpdateBudget} onDeleteBudget={handleDeleteBudget} onAddContact={handleAddContact} onUpdateContact={handleUpdateContact} onDeleteContact={handleDeleteContact} onUpdateTotalBudget={setTotalBudget} onAddChecklist={handleAddChecklist} onToggleChecklist={handleToggleChecklist} onDeleteChecklist={handleDeleteChecklist} onAiChecklist={handleAiChecklist} isLoadingAi={isLoading} lang={lang}
                    toBuyList={trips.find(t => t.id === activeTripId)?.toBuyList || []}
                    onAddToBuy={() => { vibrate(); const newItem: ToBuyItem = { id: `tb-${Date.now()}`, item: '', shop: '', address: '', website: '', checked: false }; setTrips(prev => prev.map(t => t.id === activeTripId ? { ...t, toBuyList: [...(t.toBuyList || []), newItem] } : t)); }}
                    onUpdateToBuy={(updated) => { setTrips(prev => prev.map(t => t.id === activeTripId ? { ...t, toBuyList: (t.toBuyList || []).map(tb => tb.id === updated.id ? updated : tb) } : t)); }}
                    onDeleteToBuy={(id) => { setTrips(prev => prev.map(t => t.id === activeTripId ? { ...t, toBuyList: (t.toBuyList || []).filter(tb => tb.id !== id) } : t)); }}
                    onToggleToBuy={(id) => { setTrips(prev => prev.map(t => t.id === activeTripId ? { ...t, toBuyList: (t.toBuyList || []).map(tb => tb.id === id ? { ...tb, checked: !tb.checked } : tb) } : t)); }}
                />
            </>
        )}
      </main>
      <BottomNavigation page={activeScreen} lang={lang} onNavigate={(page) => { vibrate(); setActiveScreen(page); }} onCreateTrip={handleCreateTrip} />

      {showDestSelector && (
          <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-sm flex flex-col p-6 animate-fade-in">
               <div className="flex justify-between items-center mb-6 pt-[calc(env(safe-area-inset-top)+20px)]">
                   <h3 className="text-lg font-bold text-white uppercase tracking-wider">{T.SELECT_DEST[lang]}</h3>
                   <button onClick={() => setShowDestSelector(false)} className="text-neutral-500 hover:text-white p-2 text-xl">✕</button>
               </div>
               <input autoFocus className="bg-neutral-900 border border-neutral-700 rounded-lg p-4 text-sm text-white mb-4 w-full outline-none focus:border-white" style={{ fontFamily: 'inherit', textTransform: 'uppercase' }} placeholder={T.SEARCH_OR_ADD_DEST[lang]} value={destSearch} onChange={(e) => setDestSearch(e.target.value.toUpperCase())} />
               <div className="flex-1 overflow-y-auto no-scrollbar space-y-6">
                   {Object.entries(COUNTRY_CITIES).map(([country, cities]) => {
                       const filteredCities = (cities as string[]).filter(c => c.includes(normalizedDestinationSearch));
                       if (filteredCities.length === 0 && destSearch && country !== "OTHERS") return null;
                       return (
                           <div key={country}>
                               <h4 className="text-[10px] text-neutral-500 font-bold uppercase mb-2 sticky top-0 bg-black py-1">{country}</h4>
                               <div className="grid grid-cols-2 gap-2">
                                   {filteredCities.map(city => (<button key={city} onClick={() => handleSelectDestination(city)} className="text-left p-3 rounded-lg bg-neutral-900 border border-neutral-800 text-xs text-white font-medium uppercase active:scale-95 transition-all" style={{ fontFamily: 'inherit' }}>{city.toUpperCase()}</button>))}
                                   {country === 'OTHERS' && normalizedDestinationSearch && !hasDestinationMatches && (
                                       <button onClick={() => handleSelectDestination(normalizedDestinationSearch)} className="col-span-2 text-left p-3 rounded-lg bg-neutral-900 border border-dashed border-neutral-700 text-xs text-white font-medium uppercase active:scale-95 transition-all" style={{ fontFamily: 'inherit' }}>
                                           + {T.ADD_DESTINATION[lang]}: {normalizedDestinationSearch}
                                       </button>
                                   )}
                               </div>
                               {country === 'OTHERS' && <p className="mt-2 text-[9px] text-neutral-600 uppercase tracking-wide">{T.OTHERS_HELPER[lang]}</p>}
                           </div>
                       )
                   })}
               </div>
          </div>
      )}

      {showFlagSelector && (
          <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center p-6">
               <div className="bg-neutral-900 border border-neutral-700 rounded-2xl p-6 w-full max-w-xs shadow-2xl relative">
                   <button onClick={() => setShowFlagSelector(false)} className="absolute top-3 right-3 text-neutral-500 hover:text-white">✕</button>
                   <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-wider text-center">{T.SELECT_COUNTRY[lang]}</h3>
                   <div className="grid grid-cols-5 gap-3">
                       {FLAGS.map(flag => (<button key={flag} onClick={() => handleSelectFlag(flag)} className="text-2xl hover:scale-125 transition-transform p-1">{flag}</button>))}
                   </div>
               </div>
          </div>
      )}

      {showNotes && (
          <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex flex-col px-6 pb-6 pt-[calc(env(safe-area-inset-top)+20px)] animate-fade-in">
              <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
                      {T.QUICK_NOTES[lang]}
                  </h3>
                  <button onClick={() => setShowNotes(false)} className="text-neutral-500 hover:text-white p-2 text-xl">✕</button>
              </div>
              <textarea className="flex-1 bg-neutral-900 border border-neutral-800 rounded-xl p-4 text-sm text-neutral-300 focus:outline-none focus:border-neutral-700 resize-none leading-relaxed" placeholder="Type anything here..." value={tripNotes} onChange={(e) => setTripNotes(e.target.value)} autoFocus />
              <div className="mt-2 text-center text-[10px] text-neutral-600">Autosaved to Trip</div>
          </div>
      )}
    </div>
  );
};

export default App;

