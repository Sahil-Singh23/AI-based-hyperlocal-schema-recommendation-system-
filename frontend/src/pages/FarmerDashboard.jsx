import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getRecommendations, createFarmerProfile, updateNotificationPreference, logoutFarmer, getAuthFarmer, sendDossierEmail } from '../services/api';
import { DISTRICT_PROFILES } from '../data/geoData';
import { TRANSLATIONS } from '../data/translations';
import { 
  MapPin, User, Wheat, DollarSign, Tag, CheckCircle2, Award, 
  AlertCircle, RefreshCw, CloudSun, Compass, Layers, ExternalLink,
  LocateFixed, ShieldCheck, UserPlus, ChevronRight, Sparkles, Calendar, Languages,
  FileDown, Clock, ArrowRight, Search, Filter, X, LogOut, LogIn, KeyRound,
  Mail, BrainCircuit, Scale, Bell, BellOff
} from 'lucide-react';
import { generateFarmerDossierPDF } from '../utils/pdfGenerator';
import PortalHeader from '../components/PortalHeader';
import FarmerAuthGateway from '../components/FarmerAuthGateway';
import AIDecisionModal from '../components/AIDecisionModal';
import AIvsSQLBenchmark from '../components/AIvsSQLBenchmark';

// Helper to determine accurate official government portal for scheme application
export const getOfficialSchemePortal = (rec) => {
  let url = rec.source_url || rec.application_url || rec.url;
  if (url && typeof url === 'string' && url.trim().startsWith('http')) {
    let hostname = '';
    try {
      hostname = new URL(url).hostname.replace(/^www\./, '');
    } catch (_) {
      hostname = 'gov.in';
    }
    return { url: url.trim(), portalName: hostname };
  }

  const title = (rec.title || '').toLowerCase();
  const level = (rec.level || '').toLowerCase();
  if (title.includes('pm kisan') || title.includes('pm-kisan')) {
    return { url: 'https://pmkisan.gov.in', portalName: 'pmkisan.gov.in' };
  }
  if (title.includes('fasal bima') || title.includes('pmfby') || title.includes('crop insurance')) {
    return { url: 'https://pmfby.gov.in', portalName: 'pmfby.gov.in' };
  }
  if (title.includes('soil health')) {
    return { url: 'https://soilhealth.dac.gov.in', portalName: 'soilhealth.dac.gov.in' };
  }
  if (title.includes('kisan credit card') || title.includes('kcc')) {
    return { url: 'https://www.myscheme.gov.in/schemes/kcc', portalName: 'myscheme.gov.in' };
  }
  if (title.includes('karnataka') || level === 'state' || rec.beneficiary_states === 'Karnataka') {
    return { url: 'https://fruits.karnataka.gov.in', portalName: 'fruits.karnataka.gov.in' };
  }

  return { url: 'https://www.myscheme.gov.in', portalName: 'myscheme.gov.in' };
};

export const NEARBY_VILLAGES_BY_DISTRICT = {
  'Bengaluru Urban': ['Devanahalli', 'Yelahanka', 'Kengeri', 'Anekal', 'Sarjapur', 'Attibele', 'Varthur', 'Hesaraghatta'],
  'Bengaluru Rural': ['Doddaballapur', 'Nelamangala', 'Hosakote', 'Devanahalli', 'Vijayapura', 'Doddabelavangala', 'Tubagere'],
  'Bengaluru': ['Devanahalli', 'Yelahanka', 'Kengeri', 'Anekal', 'Sarjapur', 'Nelamangala'],
  'Ramanagara': ['Channapatna', 'Kanakapura', 'Magadi', 'Bidadi', 'Harohalli', 'Kuduru'],
  'Mandya': ['Malavalli', 'Maddur', 'Pandavapura', 'Nagamangala', 'Krishnarajpet', 'Srirangapatna'],
  'Mysuru': ['Hunsur', 'Nanjangud', 'T. Narasipura', 'Periyapatna', 'K.R. Nagar', 'Varuna'],
  'Belagavi': ['Gokak', 'Chikkodi', 'Athani', 'Bailhongal', 'Hukkeri', 'Raibag', 'Sankeshwar'],
  'Shivamogga': ['Bhadravati', 'Sagar', 'Shikaripura', 'Soraba', 'Thirthahalli', 'Hosanagara'],
  'Kalaburagi': ['Aland', 'Afzalpur', 'Chittapur', 'Sedam', 'Chincholi', 'Jewargi']
};

const FarmerDashboard = () => {
  // Multilingual state: 'en' | 'hi' | 'kn' | 'gu'
  const [lang, setLang] = useState('en');
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  // Active section tab: 'schemes' | 'profile' | 'weather'
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'schemes';

  // Scheme Filter States (Level: All/State/Central, Eligibility, Search)
  const [schemeFilterLevel, setSchemeFilterLevel] = useState('All');
  const [schemeFilterEligibility, setSchemeFilterEligibility] = useState('All');
  const [schemeSearchQuery, setSchemeSearchQuery] = useState('');

  const [authFarmer, setAuthFarmer] = useState(() => getAuthFarmer());

  const [profile, setProfile] = useState(() => {
    const auth = getAuthFarmer();
    if (auth) {
      return {
        id: auth.id,
        name: auth.name || '',
        email: auth.email || '',
        state: auth.state || 'Karnataka',
        district: auth.district || 'Bengaluru Urban',
        village: auth.village || 'Devanahalli',
        crop_type: auth.crop_type || 'Ragi',
        land_size: auth.land_size || '3.0',
        annual_income: auth.annual_income || '150000',
        category: auth.category || 'General',
        gender: auth.gender || 'Male',
        age: auth.age || '42',
        email_notifications: auth.email_notifications !== false
      };
    }
    const saved = localStorage.getItem('farmer_scheme_profile') || localStorage.getItem('kisan_farmer_account');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return {
          id: parsed.id,
          name: parsed.name || '',
          email: parsed.email || '',
          state: parsed.state || 'Karnataka',
          district: parsed.district || 'Bengaluru Urban',
          village: parsed.village || 'Devanahalli',
          crop_type: parsed.crop_type || 'Ragi',
          land_size: parsed.land_size || '3.0',
          annual_income: parsed.annual_income || '150000',
          category: parsed.category || 'General',
          gender: parsed.gender || 'Male',
          age: parsed.age || '42',
          email_notifications: parsed.email_notifications !== false
        };
      } catch (_) {}
    }
    return {
      name: '',
      email: '',
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      village: 'Devanahalli',
      crop_type: 'Ragi',
      land_size: '3.0',
      annual_income: '150000',
      category: 'General',
      gender: 'Male',
      age: '42',
      email_notifications: true
    };
  });

  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // Real Free Email Notification & Explainable AI Modal States
  const [selectedSchemeForModal, setSelectedSchemeForModal] = useState(null);
  const [emailSending, setEmailSending] = useState(false);
  const [emailSuccessMsg, setEmailSuccessMsg] = useState(null);
  const [emailError, setEmailError] = useState(null);
  const [notifSaving, setNotifSaving] = useState(false);

  // Compute filtered recommendations based on level, eligibility and keyword search
  const filteredRecommendations = recommendations.filter(rec => {
    if (schemeFilterLevel === 'State' && rec.level !== 'State') return false;
    if (schemeFilterLevel === 'Central' && rec.level === 'State') return false;
    if (schemeFilterEligibility === 'Eligible' && !rec.eligibility?.is_eligible) return false;
    if (schemeSearchQuery.trim()) {
      const q = schemeSearchQuery.toLowerCase();
      const matchesTitle = (rec.title || '').toLowerCase().includes(q);
      const matchesDesc = (rec.description || '').toLowerCase().includes(q);
      const matchesTags = (rec.tags || '').toLowerCase().includes(q);
      const matchesMinistry = (rec.ministry || '').toLowerCase().includes(q);
      if (!matchesTitle && !matchesDesc && !matchesTags && !matchesMinistry) return false;
    }
    return true;
  });

  // GPS Location detection state
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsMessage, setGpsMessage] = useState(null);

  // Hyperlocal Weather & Agro-Climate State
  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);

  const selectedStateDistricts = DISTRICT_PROFILES[profile.state] || {};
  const currentAgroProfile = selectedStateDistricts[profile.district] || null;
  const nearbyVillages = NEARBY_VILLAGES_BY_DISTRICT[profile.district] || [];

  // Browser Geolocation Fetcher (Automatic + Manual trigger)
  const detectLocationFromBrowser = (isAuto = false) => {
    if (!navigator.geolocation) {
      if (!isAuto) setGpsMessage({ type: 'error', text: 'Geolocation is not supported by your browser.' });
      return;
    }

    setGpsLoading(true);
    if (!isAuto) {
      setGpsMessage({ type: 'info', text: 'Acquiring GPS coordinates from your device...' });
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const response = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
          );
          const data = await response.json();

          const detectedState = data.principalSubdivision || '';
          const localityInfo = data.localityInfo?.administrative || [];
          
          let rawDistrict = '';
          const districtObj = localityInfo.find(item => 
            item.description?.toLowerCase().includes('district') || 
            item.name?.toLowerCase().includes('district') ||
            item.adminLevel === 5
          );

          if (districtObj) {
            rawDistrict = districtObj.name.replace(/district/gi, '').trim();
          } else {
            rawDistrict = data.locality || data.city || '';
          }

          // State matching
          const stateMatch = Object.keys(DISTRICT_PROFILES).find(
            s => s.toLowerCase() === detectedState.toLowerCase()
          ) || 'Karnataka';

          // District matching with intelligent Bengaluru handling
          const districtKeys = Object.keys(DISTRICT_PROFILES[stateMatch] || {});
          
          let matchedDistrict = null;
          const searchContext = `${rawDistrict} ${data.city || ''} ${data.locality || ''} ${localityInfo.map(l => l.name).join(' ')}`.toLowerCase();

          if (searchContext.includes('bangalore') || searchContext.includes('bengaluru')) {
            matchedDistrict = (searchContext.includes('rural') || searchContext.includes('doddaballapur') || searchContext.includes('nelamangala') || searchContext.includes('hosakote'))
              ? 'Bengaluru Rural'
              : 'Bengaluru Urban';
          } else {
            matchedDistrict = districtKeys.find(
              d => d.toLowerCase().includes(rawDistrict.toLowerCase()) || 
                   rawDistrict.toLowerCase().includes(d.toLowerCase())
            ) || districtKeys[0];
          }

          // Extract village or locality
          const detectedVillage = data.locality || data.city || (localityInfo[localityInfo.length - 1]?.name) || '';

          // Determine appropriate crop for matched district
          const distData = DISTRICT_PROFILES[stateMatch]?.[matchedDistrict];
          const suggestedCrop = (distData?.major_crops || distData?.crops)?.[0] || 'Ragi';

          setProfile(prev => ({
            ...prev,
            state: stateMatch,
            district: matchedDistrict,
            village: detectedVillage || prev.village || 'Devanahalli',
            crop_type: prev.crop_type || suggestedCrop
          }));

          setGpsMessage({ 
            type: 'success', 
            text: `📍 Location accurately detected: ${matchedDistrict}, ${stateMatch} (GPS Lat: ${latitude.toFixed(4)}, Lon: ${longitude.toFixed(4)}) — Locality: ${detectedVillage || 'Devanahalli'}` 
          });
        } catch (err) {
          console.error('Reverse geocode error:', err);
          if (!isAuto) {
            setGpsMessage({ type: 'error', text: 'Could not resolve district name from GPS coordinates.' });
          }
        } finally {
          setGpsLoading(false);
        }
      },
      (err) => {
        setGpsLoading(false);
        if (!isAuto) {
          let msg = 'Failed to get location.';
          if (err.code === err.PERMISSION_DENIED) {
            msg = 'Location permission denied by user. Please select district & village manually below.';
          }
          setGpsMessage({ type: 'error', text: msg });
        }
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  // Auto-detect location on initial load if no profile is saved
  useEffect(() => {
    if (!authFarmer && navigator.geolocation) {
      detectLocationFromBrowser(true);
    }
  }, [authFarmer]);

  // Listen to auth state changes across application (e.g. sidebar logout)
  useEffect(() => {
    const handleAuthChange = () => {
      const current = getAuthFarmer();
      setAuthFarmer(current);
      if (!current) {
        setRecommendations([]);
        setHasSearched(false);
      }
    };
    window.addEventListener('farmer-auth-change', handleAuthChange);
    window.addEventListener('storage', handleAuthChange);
    return () => {
      window.removeEventListener('farmer-auth-change', handleAuthChange);
      window.removeEventListener('storage', handleAuthChange);
    };
  }, []);

  // Auto-trigger recommendations upon sign in / creation if not already fetched
  useEffect(() => {
    if (authFarmer && recommendations.length === 0 && !loading && !hasSearched) {
      handleGetRecommendations(null, authFarmer);
    }
  }, [authFarmer]);

  // Fetch real-time weather
  useEffect(() => {
    if (currentAgroProfile?.lat && currentAgroProfile?.lon) {
      setWeatherLoading(true);
      fetch(`https://api.open-meteo.com/v1/forecast?latitude=${currentAgroProfile.lat}&longitude=${currentAgroProfile.lon}&current_weather=true`)
        .then(res => res.json())
        .then(data => {
          if (data?.current_weather) {
            setWeather({
              temp: data.current_weather.temperature,
              wind: data.current_weather.windspeed,
              time: data.current_weather.time
            });
          }
        })
        .catch(err => console.error('Weather API error:', err))
        .finally(() => setWeatherLoading(false));
    } else {
      setWeather(null);
    }
  }, [profile.state, profile.district, currentAgroProfile]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'state') {
      const firstDistrict = Object.keys(DISTRICT_PROFILES[value] || {})[0] || '';
      const distData = DISTRICT_PROFILES[value]?.[firstDistrict];
      const firstCrop = (distData?.major_crops || distData?.crops)?.[0] || '';
      setProfile({
        ...profile,
        state: value,
        district: firstDistrict,
        crop_type: firstCrop || profile.crop_type
      });
    } else if (name === 'district') {
      const distData = DISTRICT_PROFILES[profile.state]?.[value];
      const suggestedCrop = (distData?.major_crops || distData?.crops)?.[0] || '';
      setProfile({
        ...profile,
        district: value,
        crop_type: suggestedCrop || profile.crop_type
      });
    } else {
      setProfile({ ...profile, [name]: value });
    }
  };

  const handleAuthSuccess = (user) => {
    setAuthFarmer(user);
    const newProfile = {
      id: user.id,
      name: user.name || '',
      email: user.email || '',
      state: user.state || 'Karnataka',
      district: user.district || 'Bengaluru Urban',
      village: user.village || 'Devanahalli',
      crop_type: user.crop_type || 'Ragi',
      land_size: user.land_size || '3.0',
      annual_income: user.annual_income || '150000',
      category: user.category || 'General',
      gender: user.gender || 'Male',
      age: user.age || '42',
      email_notifications: user.email_notifications !== false
    };
    setProfile(newProfile);
    setSuccessMsg(`Welcome, ${user.name}! Account authenticated.`);
    window.dispatchEvent(new Event('farmer-auth-change'));
    handleGetRecommendations(null, newProfile);
  };

  const handleLogout = () => {
    logoutFarmer();
    localStorage.removeItem('farmer_scheme_profile');
    localStorage.removeItem('kisan_farmer_account');
    setAuthFarmer(null);
    setRecommendations([]);
    setHasSearched(false);
    setSuccessMsg(null);
    setError(null);
    window.dispatchEvent(new Event('farmer-auth-change'));
  };

  const handleToggleEmailNotifications = async () => {
    const nextValue = !(profile.email_notifications !== false);
    const updatedProfile = { ...profile, email_notifications: nextValue };
    setProfile(updatedProfile);
    setNotifSaving(true);
    setError(null);

    try {
      await updateNotificationPreference({
        id: profile.id || authFarmer?.id,
        email: profile.email || authFarmer?.email,
        email_notifications: nextValue
      });

      const updatedSession = { ...(authFarmer || {}), ...updatedProfile };
      localStorage.setItem('farmer_auth_session', JSON.stringify(updatedSession));
      localStorage.setItem('farmer_scheme_profile', JSON.stringify(updatedSession));
      setAuthFarmer(updatedSession);
      setSuccessMsg(
        nextValue
          ? 'Email notifications enabled. You will receive scheme alerts and dossier updates.'
          : 'Email notifications paused. Automated scheme alert emails are turned off.'
      );
    } catch (err) {
      setProfile({ ...profile, email_notifications: !nextValue });
      setError(err.message || 'Failed to update email notification setting.');
    } finally {
      setNotifSaving(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setRegistering(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const updatedData = {
        ...authFarmer,
        ...profile,
        land_size: parseFloat(profile.land_size) || 0,
        annual_income: parseFloat(profile.annual_income) || 0
      };

      await createFarmerProfile(updatedData);
      localStorage.setItem('farmer_auth_session', JSON.stringify(updatedData));
      localStorage.setItem('farmer_scheme_profile', JSON.stringify(updatedData));
      setAuthFarmer(updatedData);
      setSuccessMsg('Profile updated successfully! Refreshing recommendations...');
      window.dispatchEvent(new Event('farmer-auth-change'));
      await handleGetRecommendations(null, updatedData);
    } catch (err) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setRegistering(false);
    }
  };

  const handleGetRecommendations = async (e, profileOverride = null) => {
    if (e && e.preventDefault) e.preventDefault();
    setLoading(true);
    setError(null);
    setRecommendations([]); 
    
    const targetProfile = profileOverride || profile;
    try {
      const results = await getRecommendations(targetProfile);
      setRecommendations(results);
      setHasSearched(true);
    } catch (err) {
      setError(err.message || 'Failed to fetch recommendations. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadDossier = () => {
    if (!recommendations || recommendations.length === 0) {
      alert("No scheme recommendations available. Click 'Get Schemes' first.");
      return;
    }
    setDownloadingPdf(true);
    try {
      generateFarmerDossierPDF(profile, recommendations, currentAgroProfile);
      setSuccessMsg("Farmer Scheme Dossier (PDF) successfully generated and downloaded!");
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err) {
      console.error("PDF generation failed:", err);
      setError("Failed to generate PDF dossier.");
    } finally {
      setTimeout(() => setDownloadingPdf(false), 600);
    }
  };

  const handleSendEmailDossier = async () => {
    if (!recommendations || recommendations.length === 0) {
      alert("No scheme recommendations available. Click 'Get Schemes' first.");
      return;
    }

    const targetEmail = profile.email || authFarmer?.email;
    if (!targetEmail) {
      alert("Please ensure your email address is specified in your profile to receive this dossier.");
      return;
    }

    setEmailSending(true);
    setEmailError(null);
    setEmailSuccessMsg(null);

    try {
      const res = await sendDossierEmail(targetEmail, profile, recommendations, currentAgroProfile);
      setEmailSuccessMsg({
        text: res.message || `AI Scheme Dossier dispatched to ${targetEmail}!`,
        previewUrl: res.previewUrl
      });
      setTimeout(() => {
        // keep preview accessible if ethereal
      }, 10000);
    } catch (err) {
      console.error('Email dossier dispatch error:', err);
      setEmailError(err.message || 'Failed to dispatch email.');
    } finally {
      setEmailSending(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Top Utility Bar with Language Selector */}
      <div className="flex items-center justify-end">
        <div className="flex items-center space-x-1.5 bg-white border border-[#e5dfd3] px-3.5 py-1.5 rounded-full shadow-2xs text-xs font-medium text-[#1a1614]">
          <Languages size={14} className="text-[#d77435]" />
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            className="bg-transparent border-none outline-none cursor-pointer pr-1 text-xs font-medium text-[#1a1614]"
            aria-label="Select Language"
          >
            <option value="en">English</option>
            <option value="hi">हिंदी (Hindi)</option>
            <option value="kn">ಕನ್ನಡ (Kannada)</option>
            <option value="gu">ગુજરાતી (Gujarati)</option>
          </select>
        </div>
      </div>

      {/* Live Dynamic Portal Header with Good Morning, Time, Date & Location Updates */}
      <PortalHeader 
        portalType="farmer"
        userName={authFarmer?.name || profile?.name}
        location={`${profile.district || 'Bengaluru Urban'}, ${profile.state || 'Karnataka'}`}
        village={profile.village}
        weather={weather}
        season="Rabi Cropping Season 2026–27 (Active Sowing)"
      />

      {/* If Not Authenticated: Render Farmer Auth Gateway */}
      {!authFarmer ? (
        <div className="py-2">
          <FarmerAuthGateway onAuthSuccess={handleAuthSuccess} />
        </div>
      ) : (
        <>
          {/* Dashboard Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-2 border-b border-dashed border-[#e5dfd3] pb-3.5">
            <button
              type="button"
              onClick={() => setSearchParams({ tab: 'schemes' })}
              className={`px-4 py-2 rounded-full text-xs font-medium transition-all flex items-center space-x-2 cursor-pointer border ${
                activeTab === 'schemes'
                  ? 'bg-[#1a1614] text-[#fafbf7] border-[#1a1614]'
                  : 'bg-white text-[#66635f] hover:text-[#1a1614] hover:bg-[#f4f1ea] border-[#e5dfd3]'
              }`}
            >
              <Award size={14} className={activeTab === 'schemes' ? 'text-[#d77435]' : ''} />
              <span>Recommended Schemes</span>
              {recommendations.length > 0 && (
                <span className={`px-1.5 py-0.5 rounded-full font-mono text-[10px] ${activeTab === 'schemes' ? 'bg-[#d77435] text-[#fafbf7]' : 'bg-[#f4f1ea] text-[#1a1614]'}`}>
                  {recommendations.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSearchParams({ tab: 'profile' })}
              className={`px-4 py-2 rounded-full text-xs font-medium transition-all flex items-center space-x-2 cursor-pointer border ${
                activeTab === 'profile'
                  ? 'bg-[#1a1614] text-[#fafbf7] border-[#1a1614]'
                  : 'bg-white text-[#66635f] hover:text-[#1a1614] hover:bg-[#f4f1ea] border-[#e5dfd3]'
              }`}
            >
              <User size={14} className={activeTab === 'profile' ? 'text-[#d77435]' : ''} />
              <span>Profile & Land Details</span>
            </button>

            <button
              type="button"
              onClick={() => setSearchParams({ tab: 'weather' })}
              className={`px-4 py-2 rounded-full text-xs font-medium transition-all flex items-center space-x-2 cursor-pointer border ${
                activeTab === 'weather'
                  ? 'bg-[#1a1614] text-[#fafbf7] border-[#1a1614]'
                  : 'bg-white text-[#66635f] hover:text-[#1a1614] hover:bg-[#f4f1ea] border-[#e5dfd3]'
              }`}
            >
              <Compass size={14} className={activeTab === 'weather' ? 'text-[#d77435]' : ''} />
              <span>Agro-Climatic Advisory</span>
            </button>

            <button
              type="button"
              onClick={() => setSearchParams({ tab: 'benchmark' })}
              className={`px-4 py-2 rounded-full text-xs font-medium transition-all flex items-center space-x-2 cursor-pointer border ${
                activeTab === 'benchmark'
                  ? 'bg-[#1a1614] text-[#fafbf7] border-[#1a1614]'
                  : 'bg-white text-[#66635f] hover:text-[#1a1614] hover:bg-[#f4f1ea] border-[#e5dfd3]'
              }`}
            >
              <BrainCircuit size={14} className={activeTab === 'benchmark' ? 'text-[#d77435]' : ''} />
              <span>Why AI? (AI vs SQL)</span>
            </button>
          </div>

          {/* Tab 1: Profile & Land Details */}
          {activeTab === 'profile' && (
            <div id="profile-section" className="max-w-4xl mx-auto w-full space-y-6">
              {/* Authenticated Farmer Session Card */}
              <div className="bg-[#1a1614] text-[#fafbf7] rounded-2xl p-5 sm:p-6 border border-white/10 shadow-sm relative overflow-hidden">
                <div className="absolute inset-0 am-hairline-grid pointer-events-none opacity-50" />
                <div className="absolute top-0 right-0 w-72 h-72 rounded-full bg-[#d77435]/10 blur-[100px] pointer-events-none"></div>
                
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative z-10">
                  <div className="flex items-start sm:items-center space-x-4">
                    <div className="w-14 h-14 rounded-xl bg-[#fafbf7] text-[#1a1614] font-display font-semibold text-2xl flex items-center justify-center shrink-0">
                      {authFarmer.name?.charAt(0) || 'F'}
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-xl sm:text-2xl font-medium text-[#fafbf7]">{authFarmer.name}</h3>
                        <span className="font-mono text-[10px] font-medium bg-[#1f1b19] text-[#f2a679] border border-[#d77435]/30 px-2.5 py-0.5 rounded-full flex items-center space-x-1">
                          <ShieldCheck size={12} className="text-[#d77435]" />
                          <span>Verified Citizen Account</span>
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#989693]">
                        <span className="font-mono text-[#989693]">{authFarmer.email}</span>
                        <span>·</span>
                        <span className="text-[#fafbf7] font-medium">{profile.district}, {profile.state}</span>
                        {profile.village && <span>({profile.village})</span>}
                        <span>·</span>
                        <span>{profile.crop_type} ({profile.land_size} Acres)</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleGetRecommendations(null, profile)}
                      disabled={loading}
                      className="bg-[#fafbf7] hover:bg-[#f4f1ea] text-[#1a1614] text-xs font-semibold px-4 py-2 rounded-full transition-all flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw size={13} className={`${loading ? 'animate-spin' : ''} text-[#d77435]`} />
                      <span>{loading ? 'Matching...' : 'Re-run AI Match'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="bg-[#1f1b19] hover:bg-[#26211e] text-[#fafbf7] border border-white/15 text-xs font-medium px-3.5 py-2 rounded-xl transition-all flex items-center space-x-1.5 cursor-pointer"
                      title="Create a new farmer account or switch credentials"
                    >
                      <UserPlus size={13} className="text-[#d77435]" />
                      <span>Switch / New Account</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="bg-[#1f1b19] hover:bg-rose-950/60 text-rose-300 border border-rose-500/30 text-xs font-medium px-3.5 py-2 rounded-xl transition-all flex items-center space-x-1.5 cursor-pointer"
                      title="Sign out of current account"
                    >
                      <LogOut size={13} />
                      <span>Log Out</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Main Content Layout */}
              <div className="glass-panel p-6 sm:p-8">
                <div className="flex items-center justify-between mb-5 pb-4 border-b border-dashed border-[#e5dfd3]">
                  <h2 className="font-display text-2xl font-medium flex items-center space-x-2 text-[#1a1614]">
                    <User size={20} className="text-[#d77435]" />
                    <span>{t.registrationTitle}</span>
                  </h2>
                  <span className="font-mono text-[10px] font-medium text-[#d77435] bg-[#fdf4ee] border border-[#d77435]/30 px-2.5 py-1 rounded-full uppercase tracking-[0.1em]">
                    Step 1 of 2
                  </span>
                </div>

            {/* GPS Location Auto-Detection Bar */}
            <div className="mb-6 bg-[#faf8f3] border border-[#e5dfd3] rounded-xl p-4">
              <div className="flex items-center justify-between gap-3 mb-2">
                <div className="flex items-center space-x-2 text-xs font-semibold text-[#1a1614]">
                  <MapPin size={15} className="text-[#d77435]" />
                  <span>{t.autoGpsTitle}</span>
                </div>
                <button
                  type="button"
                  onClick={detectLocationFromBrowser}
                  disabled={gpsLoading}
                  className="flex items-center space-x-1.5 text-xs font-medium text-[#1a1614] hover:text-[#d77435] bg-white border border-[#e5dfd3] hover:border-[#d77435] px-3.5 py-1.5 rounded-full transition-all cursor-pointer disabled:opacity-50"
                >
                  <LocateFixed size={13} className={gpsLoading ? 'animate-spin' : ''} />
                  <span>{gpsLoading ? t.gpsDetecting : t.autoGpsBtn}</span>
                </button>
              </div>
              <p className="text-[11px] text-[#66635f]">
                Click <strong className="text-[#1a1614]">{t.autoGpsBtn}</strong> to automatically detect your state & district via browser geolocation.
              </p>

              {gpsMessage && (
                <div className={`mt-3 text-xs p-2.5 rounded-xl flex items-start space-x-2 ${
                  gpsMessage.type === 'success' 
                    ? 'bg-emerald-50 text-[#2d6a4f] border border-emerald-200'
                    : gpsMessage.type === 'error'
                    ? 'bg-[#fdf4ee] text-[#d77435] border border-[#d77435]/30'
                    : 'bg-white text-[#1a1614] border border-[#e5dfd3]'
                }`}>
                  <span className="leading-tight">{gpsMessage.text}</span>
                </div>
              )}
            </div>

            {successMsg && (
              <div className="bg-emerald-50 border border-emerald-200 text-[#1a1614] text-xs p-3.5 rounded-xl mb-4 flex items-center space-x-2">
                <CheckCircle2 size={16} className="text-[#2d6a4f] shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div>
                <label className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#66635f] mb-1.5">{t.fullName}</label>
                <div className="relative">
                  <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#989693]" />
                  <input 
                    required 
                    type="text" 
                    name="name" 
                    value={profile.name} 
                    onChange={handleChange} 
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-[#1a1614] focus:ring-2 focus:ring-[#d77435]/40 focus:border-[#d77435] focus:bg-white outline-none transition-all" 
                    placeholder="e.g. Ramesh Patil" 
                  />
                </div>
              </div>

              {/* State & District Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#66635f] mb-1.5">{t.state}</label>
                  <select 
                    required 
                    name="state" 
                    value={profile.state} 
                    onChange={handleChange} 
                    className="w-full px-3 py-2.5 text-sm bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-[#1a1614] focus:ring-2 focus:ring-[#d77435]/40 focus:border-[#d77435] outline-none transition-all cursor-pointer"
                  >
                    {Object.keys(DISTRICT_PROFILES).map(st => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#66635f] mb-1.5">{t.district}</label>
                  <select 
                    required 
                    name="district" 
                    value={profile.district} 
                    onChange={handleChange} 
                    className="w-full px-3 py-2.5 text-sm bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-[#1a1614] focus:ring-2 focus:ring-[#d77435]/40 focus:border-[#d77435] outline-none transition-all cursor-pointer"
                  >
                    {Object.keys(selectedStateDistricts).map(dist => (
                      <option key={dist} value={dist}>{dist}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#66635f]">
                    {t.village} / Taluk / Hobli
                  </label>
                  {profile.village && (
                    <span className="font-mono text-[10px] text-[#d77435] bg-[#fdf4ee] border border-[#d77435]/30 px-2 py-0.5 rounded-full font-medium">
                      Selected: {profile.village}
                    </span>
                  )}
                </div>
                <input 
                  type="text" 
                  name="village" 
                  value={profile.village} 
                  onChange={handleChange} 
                  className="w-full px-3 py-2.5 text-sm bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-[#1a1614] focus:ring-2 focus:ring-[#d77435]/40 focus:border-[#d77435] focus:bg-white outline-none transition-all" 
                  placeholder="e.g. Devanahalli, Yelahanka, Nelamangala" 
                />

                {/* Nearby Village / Taluk Quick Selector */}
                {nearbyVillages.length > 0 && (
                  <div className="mt-2.5 bg-[#faf8f3] border border-[#e5dfd3] rounded-xl p-3">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-medium text-[#1a1614] flex items-center space-x-1">
                        <MapPin size={12} className="text-[#d77435]" />
                        <span>Nearby Agricultural Villages / Taluks ({profile.district}):</span>
                      </span>
                      <span className="font-mono text-[10px] text-[#989693]">Click to choose</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {nearbyVillages.map((v) => {
                        const isSelected = profile.village?.toLowerCase() === v.toLowerCase();
                        return (
                          <button
                            key={v}
                            type="button"
                            onClick={() => setProfile(prev => ({ ...prev, village: v }))}
                            className={`text-xs px-2.5 py-1 rounded-full border font-medium transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-[#1a1614] text-[#fafbf7] border-[#1a1614]'
                                : 'bg-white text-[#66635f] border-[#e5dfd3] hover:border-[#d77435] hover:text-[#1a1614]'
                            }`}
                          >
                            {isSelected ? `✓ ${v}` : `+ ${v}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#66635f] mb-1.5">{t.crop}</label>
                  <div className="relative">
                    <Wheat size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#989693]" />
                    <input 
                      required 
                      type="text" 
                      name="crop_type" 
                      value={profile.crop_type} 
                      onChange={handleChange} 
                      list="district-crops"
                      className="w-full pl-10 pr-3 py-2.5 text-sm bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-[#1a1614] focus:ring-2 focus:ring-[#d77435]/40 focus:border-[#d77435] focus:bg-white outline-none transition-all" 
                      placeholder="e.g. Ragi" 
                    />
                    <datalist id="district-crops">
                      {(currentAgroProfile?.major_crops || currentAgroProfile?.crops || []).map((c, i) => (
                        <option key={i} value={c} />
                      ))}
                    </datalist>
                  </div>
                </div>
                <div>
                  <label className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#66635f] mb-1.5">{t.landSize}</label>
                  <input 
                    type="number" 
                    step="0.1" 
                    name="land_size" 
                    value={profile.land_size} 
                    onChange={handleChange} 
                    className="w-full px-3 py-2.5 text-sm bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-[#1a1614] focus:ring-2 focus:ring-[#d77435]/40 focus:border-[#d77435] focus:bg-white outline-none transition-all" 
                    placeholder="3.0" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#66635f] mb-1.5">{t.income}</label>
                  <input 
                    type="number" 
                    min="0" 
                    name="annual_income" 
                    value={profile.annual_income} 
                    onChange={handleChange} 
                    className="w-full px-3 py-2.5 text-sm bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-[#1a1614] focus:ring-2 focus:ring-[#d77435]/40 focus:border-[#d77435] focus:bg-white outline-none transition-all" 
                    placeholder="150000" 
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#66635f] mb-1.5">{t.category}</label>
                  <select 
                    name="category" 
                    value={profile.category} 
                    onChange={handleChange} 
                    className="w-full px-3 py-2.5 text-sm bg-[#faf8f3] border border-[#e5dfd3] rounded-xl text-[#1a1614] focus:ring-2 focus:ring-[#d77435]/40 focus:border-[#d77435] outline-none transition-all cursor-pointer"
                  >
                    <option value="General">General</option>
                    <option value="OBC">OBC</option>
                    <option value="SC">SC</option>
                    <option value="ST">ST</option>
                    <option value="Minority">Minority</option>
                  </select>
                </div>
              </div>

              {/* Email Notification Toggle Setting */}
              <div className="bg-[#faf8f3] border border-[#e5dfd3] rounded-xl p-4 flex items-center justify-between gap-4">
                <div className="flex items-start space-x-3">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                    profile.email_notifications !== false
                      ? 'bg-[#1a1614] text-[#d77435] border-[#1a1614]'
                      : 'bg-white text-[#989693] border-[#e5dfd3]'
                  }`}>
                    {profile.email_notifications !== false ? <Bell size={16} /> : <BellOff size={16} />}
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-semibold text-[#1a1614]">
                        Email Scheme Notifications
                      </span>
                      <span className={`font-mono text-[10px] px-2 py-0.5 rounded-full border ${
                        profile.email_notifications !== false
                          ? 'bg-emerald-50 text-[#2d6a4f] border-emerald-200'
                          : 'bg-white text-[#66635f] border-[#e5dfd3]'
                      }`}>
                        {notifSaving ? 'Saving...' : (profile.email_notifications !== false ? 'Enabled' : 'Paused')}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#66635f] leading-relaxed">
                      Receive automatic alerts for newly matched central/state schemes and dossier updates at{' '}
                      <span className="font-mono text-[#1a1614]">{profile.email || authFarmer?.email || 'your registered email'}</span>.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={profile.email_notifications !== false}
                  aria-label="Toggle email notifications"
                  disabled={notifSaving}
                  onClick={handleToggleEmailNotifications}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#d77435]/40 disabled:opacity-60 ${
                    profile.email_notifications !== false ? 'bg-[#d77435]' : 'bg-[#d6cfc2]'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                      profile.email_notifications !== false ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row gap-3">
                <button 
                  type="submit" 
                  disabled={registering}
                  className="flex-1 bg-[#1a1614] hover:bg-[#26211e] text-[#fafbf7] font-medium py-3 px-5 rounded-full transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center space-x-2 cursor-pointer text-sm"
                >
                  <UserPlus size={16} className="text-[#d77435]" />
                  <span>{registering ? 'Updating Profile...' : 'Update Profile & Re-match'}</span>
                </button>
                    <button 
                      type="button" 
                      onClick={() => {
                        handleGetRecommendations(null, profile);
                        setSearchParams({ tab: 'schemes' });
                      }}
                      disabled={loading}
                      className="bg-[#f4f1ea] hover:bg-[#ebe6da] text-[#1a1614] border border-[#e5dfd3] font-medium py-3 px-5 rounded-xl transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center space-x-2 cursor-pointer text-sm"
                    >
                      <Award size={16} className="text-[#d77435]" />
                      <span>{loading ? 'Matching...' : 'View Recommended Schemes'}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Tab 2: Agro-Climatic Advisory */}
          {activeTab === 'weather' && (
            <div id="weather-section" className="max-w-4xl mx-auto w-full space-y-6">
              {currentAgroProfile ? (
                <div className="bg-[#1a1614] text-[#fafbf7] p-6 sm:p-8 rounded-2xl border border-white/10 shadow-sm space-y-5 relative overflow-hidden">
                  <div className="absolute inset-0 am-hairline-grid pointer-events-none opacity-50" />
                  <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between border-b border-dashed border-white/10 pb-4 gap-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 rounded-xl bg-[#1f1b19] text-[#d77435] flex items-center justify-center border border-white/10">
                        <Compass size={22} />
                      </div>
                      <div>
                        <h3 className="font-display font-medium text-xl text-[#fafbf7]">
                          {profile.district}, {profile.state}
                        </h3>
                        <p className="font-mono text-[11px] text-[#f2a679]">Hyperlocal Agro-Climatic Intelligence</p>
                      </div>
                    </div>
                    {weatherLoading ? (
                      <span className="font-mono text-xs text-[#989693] animate-pulse">Weather syncing...</span>
                    ) : weather ? (
                      <div className="flex items-center space-x-2 font-mono text-xs bg-[#1f1b19] px-4 py-2 rounded-full border border-white/10 text-[#f2a679]">
                        <CloudSun size={16} className="text-[#d77435]" />
                        <span>{weather.temp}°C · {weather.wind} km/h wind</span>
                      </div>
                    ) : null}
                  </div>

                  <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="bg-[#1f1b19] p-4 rounded-xl border border-white/10">
                      <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#989693] mb-1.5 flex items-center space-x-1.5">
                        <Layers size={14} className="text-[#d77435]" />
                        <span>{t.agroZone}</span>
                      </div>
                      <div className="font-medium text-[#fafbf7] text-sm mt-1">{currentAgroProfile.zone}</div>
                    </div>

                    <div className="bg-[#1f1b19] p-4 rounded-xl border border-white/10">
                      <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#989693] mb-1.5 flex items-center space-x-1.5">
                        <Wheat size={14} className="text-[#d77435]" />
                        <span>{t.soilProfile}</span>
                      </div>
                      <div className="font-medium text-[#fafbf7] text-sm mt-1">{currentAgroProfile.soil}</div>
                    </div>
                  </div>

                  <div className="relative z-10 bg-[#1f1b19] p-4 rounded-xl border border-white/10">
                    <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#989693] block mb-1.5">{t.regionalCrops}:</span>
                    <span className="text-[#fafbf7]/90 text-xs leading-relaxed">
                      {(currentAgroProfile.major_crops || currentAgroProfile.crops || []).join(', ')}
                    </span>
                  </div>

                  <div className="relative z-10 flex items-center justify-between pt-2">
                    <span className="font-mono text-[11px] text-[#989693]">Rabi Cropping Season 2026–27 (Active Sowing)</span>
                    <button
                      type="button"
                      onClick={() => setSearchParams({ tab: 'schemes' })}
                      className="text-xs font-medium text-[#f2a679] hover:text-[#fafbf7] flex items-center space-x-1 hover:underline cursor-pointer"
                    >
                      <span>View Schemes for this Zone</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="glass-panel p-8 text-center text-[#66635f]">
                  <p>No agro-climatic profile available for the selected district.</p>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Recommended Schemes */}
          {activeTab === 'schemes' && (
            <div id="schemes-section" className="w-full">
              <div className="glass-panel p-6 sm:p-8 flex flex-col h-full min-h-[550px] relative">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 pb-4 border-b border-dashed border-[#e5dfd3] gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-medium flex items-center space-x-2 text-[#1a1614]">
                      <Award size={20} className="text-[#d77435]" />
                      <span>{t.hyperlocalMatches}</span>
                    </h2>
                    <p className="text-xs text-[#66635f] mt-1">
                      Matched for <strong className="text-[#1a1614]">{authFarmer.name}</strong> · {profile.district}, {profile.state} ({profile.crop_type})
                    </p>
                  </div>
              {recommendations.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    id="email-dossier-btn"
                    onClick={handleSendEmailDossier}
                    disabled={emailSending}
                    className="flex items-center space-x-1.5 bg-[#f4f1ea] hover:bg-[#ebe6da] text-[#1a1614] border border-[#e5dfd3] text-xs font-medium px-3.5 py-2 rounded-xl transition-all disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
                    title="Send official AI scheme recommendations to your email"
                  >
                    <Mail size={13} className={`text-[#d77435] ${emailSending ? 'animate-bounce' : ''}`} />
                    <span>{emailSending ? 'Dispatching...' : 'Email Dossier'}</span>
                  </button>
                  <button
                    id="dossier-export-btn"
                    onClick={handleDownloadDossier}
                    disabled={downloadingPdf}
                    className="flex items-center space-x-1.5 bg-[#1a1614] hover:bg-[#26211e] text-[#fafbf7] text-xs font-medium px-4 py-2 rounded-full transition-all disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
                    title="Export personalized PDF application dossier for Panchayat/CSC"
                  >
                    <FileDown size={13} className={`text-[#d77435] ${downloadingPdf ? 'animate-bounce' : ''}`} />
                    <span>{downloadingPdf ? t.exportingPdf : t.exportDossierShort}</span>
                  </button>
                  <span className="font-mono text-[11px] font-medium bg-[#fdf4ee] text-[#d77435] border border-[#d77435]/30 px-3 py-1 rounded-full">
                    Top {recommendations.length} {t.topRanked}
                  </span>
                </div>
              )}
            </div>

            {/* Email Success / Demo Preview Banner */}
            {emailSuccessMsg && (
              <div className="bg-emerald-50 border border-emerald-200 text-[#1a1614] p-3.5 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 animate-in fade-in">
                <div className="flex items-center space-x-2.5">
                  <CheckCircle2 size={17} className="text-[#2d6a4f] shrink-0" />
                  <div>
                    <div className="font-semibold text-xs">{emailSuccessMsg.text}</div>
                    <div className="text-[11px] text-[#66635f]">Official Government Welfare Dossier delivered free of cost.</div>
                  </div>
                </div>
                {emailSuccessMsg.previewUrl && (
                  <a
                    href={emailSuccessMsg.previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-1.5 bg-[#1a1614] hover:bg-[#26211e] text-[#fafbf7] text-xs font-medium rounded-full flex items-center space-x-1.5 transition-all shrink-0 cursor-pointer"
                  >
                    <span>View Sent Email (Free Demo Link)</span>
                    <ExternalLink size={12} className="text-[#d77435]" />
                  </a>
                )}
              </div>
            )}

            {emailError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl flex items-center space-x-2 mb-4 text-xs">
                <AlertCircle size={16} className="text-rose-600 shrink-0" />
                <span>{emailError}</span>
              </div>
            )}

            {/* Error State */}
            {error && (
              <div className="bg-rose-50 border border-rose-200 text-rose-900 p-4 rounded-xl flex items-start space-x-3 mb-4 animate-in fade-in slide-in-from-top-4">
                <AlertCircle className="text-rose-600 shrink-0 mt-0.5" size={18} />
                <div>
                  <h4 className="font-sans font-semibold text-rose-900 text-sm">Recommendation Failed</h4>
                  <p className="text-xs mt-1 text-rose-800">{error}</p>
                </div>
              </div>
            )}
            
            {/* Loading State */}
            {loading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#faf8f3]/85 backdrop-blur-sm z-10 rounded-2xl">
                <div className="relative">
                  <div className="w-14 h-14 border-2 border-[#e5dfd3] border-t-[#d77435] rounded-full animate-spin"></div>
                  <div className="absolute top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 text-[#1a1614]">
                    <Compass size={20} />
                  </div>
                </div>
                <p className="mt-4 font-display text-lg font-medium text-[#1a1614]">Computing TF-IDF + Cosine Similarity...</p>
                <p className="text-xs text-[#66635f] mt-1">Weighting regional agro-zone & generating Explainable AI reasons</p>
              </div>
            )}

            {/* Empty States */}
            {!hasSearched && !loading && !error && (
              <div className="flex-1 flex flex-col items-center justify-center text-[#66635f] space-y-4 text-center p-8">
                <div className="w-20 h-20 bg-[#faf8f3] rounded-full flex items-center justify-center border border-[#e5dfd3]">
                  <Compass size={38} className="text-[#d77435]" />
                </div>
                <h3 className="font-display text-xl font-medium text-[#1a1614]">{t.welcomeTitle}</h3>
                <p className="max-w-md text-xs sm:text-sm text-[#66635f]">
                  {t.welcomeDesc}
                </p>
              </div>
            )}

            {hasSearched && !loading && !error && recommendations.length === 0 && (
              <div className="flex-1 flex flex-col items-center justify-center text-[#66635f] space-y-4 text-center p-8">
                <div className="w-18 h-18 bg-[#fdf4ee] border border-[#d77435]/30 rounded-full flex items-center justify-center text-[#d77435] mb-2">
                  <AlertCircle size={34} />
                </div>
                <h3 className="font-display text-xl font-medium text-[#1a1614]">No Eligible Matches Found</h3>
                <p className="text-xs sm:text-sm text-[#66635f]">We couldn't find schemes matching your specific profile criteria.</p>
              </div>
            )}

            {/* Recommendations Filter Bar */}
            {recommendations.length > 0 && (
              <div className="bg-[#faf8f3] p-3 rounded-xl border border-[#e5dfd3] space-y-2.5 mb-5">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                  {/* Filter Pills */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSchemeFilterLevel('All')}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer border ${
                        schemeFilterLevel === 'All'
                          ? 'bg-[#1a1614] text-[#fafbf7] border-[#1a1614]'
                          : 'bg-white text-[#66635f] hover:text-[#1a1614] border-[#e5dfd3] hover:bg-[#f4f1ea]'
                      }`}
                    >
                      All ({recommendations.length})
                    </button>

                    <button
                      type="button"
                      onClick={() => setSchemeFilterLevel('State')}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer flex items-center space-x-1 border ${
                        schemeFilterLevel === 'State'
                          ? 'bg-[#1a1614] text-[#fafbf7] border-[#1a1614]'
                          : 'bg-white text-[#66635f] hover:text-[#1a1614] border-[#e5dfd3] hover:bg-[#f4f1ea]'
                      }`}
                    >
                      <span>🏛️ State ({recommendations.filter(r => r.level === 'State').length})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSchemeFilterLevel('Central')}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer flex items-center space-x-1 border ${
                        schemeFilterLevel === 'Central'
                          ? 'bg-[#1a1614] text-[#fafbf7] border-[#1a1614]'
                          : 'bg-white text-[#66635f] hover:text-[#1a1614] border-[#e5dfd3] hover:bg-[#f4f1ea]'
                      }`}
                    >
                      <span>🇮🇳 Central ({recommendations.filter(r => r.level !== 'State').length})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSchemeFilterEligibility(prev => prev === 'Eligible' ? 'All' : 'Eligible')}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer flex items-center space-x-1 border ${
                        schemeFilterEligibility === 'Eligible'
                          ? 'bg-[#2d6a4f] text-white border-[#2d6a4f]'
                          : 'bg-white text-[#66635f] hover:text-[#1a1614] border-[#e5dfd3] hover:bg-[#f4f1ea]'
                      }`}
                    >
                      <ShieldCheck size={12} />
                      <span>100% Eligible</span>
                    </button>
                  </div>

                  {/* Search within Recommendations */}
                  <div className="relative w-full sm:w-52">
                    <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#989693]" />
                    <input
                      type="text"
                      placeholder="Filter by keyword..."
                      value={schemeSearchQuery}
                      onChange={(e) => setSchemeSearchQuery(e.target.value)}
                      className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-[#e5dfd3] rounded-full text-[#1a1614] focus:outline-none focus:ring-2 focus:ring-[#d77435]/40 focus:border-[#d77435]"
                    />
                    {schemeSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setSchemeSearchQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#989693] hover:text-[#1a1614] p-0.5 cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Filter Active Summary & Reset */}
                {(schemeFilterLevel !== 'All' || schemeFilterEligibility !== 'All' || schemeSearchQuery) && (
                  <div className="flex items-center justify-between text-[11px] text-[#66635f] px-1 pt-1.5 border-t border-dashed border-[#e5dfd3]">
                    <span>
                      Showing <strong className="text-[#1a1614]">{filteredRecommendations.length}</strong> of <strong className="text-[#1a1614]">{recommendations.length}</strong> matched schemes
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSchemeFilterLevel('All');
                        setSchemeFilterEligibility('All');
                        setSchemeSearchQuery('');
                      }}
                      className="text-[#d77435] hover:underline font-semibold cursor-pointer"
                    >
                      Clear Filters
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Empty Filter Results State */}
            {recommendations.length > 0 && filteredRecommendations.length === 0 && (
              <div className="text-center py-12 text-[#66635f] space-y-2 border border-dashed border-[#e5dfd3] rounded-xl bg-[#faf8f3]">
                <Filter size={26} className="mx-auto text-[#989693]" />
                <p className="font-display text-base font-medium text-[#1a1614]">No schemes match the active filters</p>
                <p className="text-xs text-[#66635f]">Try adjusting your keyword search or filter selection</p>
                <button
                  type="button"
                  onClick={() => {
                    setSchemeFilterLevel('All');
                    setSchemeFilterEligibility('All');
                    setSchemeSearchQuery('');
                  }}
                  className="text-xs text-[#d77435] hover:underline font-semibold mt-2 cursor-pointer"
                >
                  Reset all filters
                </button>
              </div>
            )}

            {/* Results: Cards with Explainable AI (XAI) Reasons & Eligibility Matrix */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 pb-4">
              {filteredRecommendations.map((rec, index) => (
                <div key={index} className="bg-[#faf8f3]/70 border border-[#e5dfd3] hover:border-[#d77435]/50 rounded-2xl p-5 transition-all relative overflow-hidden group">
                  <div className="absolute top-0 left-0 w-1 h-full bg-[#d77435]"></div>
                  
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between mb-2.5 gap-3">
                    <div className="pr-2 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 mb-2 font-mono">
                        {rec.level === 'State' ? (
                          <span className="text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-[#1a1614] text-[#fafbf7] flex items-center space-x-1">
                            <span>🏛️ {rec.beneficiary_states || 'State'} Government</span>
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-white text-[#1a1614] border border-[#e5dfd3]">
                            🇮🇳 Central Scheme
                          </span>
                        )}
                        {rec.level !== 'State' && rec.beneficiary_states && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white text-[#66635f] border border-[#e5dfd3] flex items-center space-x-1">
                            <MapPin size={10} className="text-[#d77435]" />
                            <span>{rec.beneficiary_states}</span>
                          </span>
                        )}
                        {rec.season && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#fdf4ee] text-[#d77435] border border-[#d77435]/30 flex items-center space-x-1">
                            <Calendar size={10} />
                            <span>{rec.season} Active</span>
                          </span>
                        )}
                      </div>
                      <h3 className="font-display font-medium text-lg text-[#1a1614] leading-snug">{rec.title}</h3>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end gap-1.5 shrink-0 font-mono">
                      {/* Relevance Score */}
                      <div className="bg-[#1a1614] text-[#fafbf7] px-2.5 py-1 rounded-full text-[11px] font-medium flex items-center space-x-1">
                        <CheckCircle2 size={12} className="text-[#d77435]" />
                        <span>{rec.match_percentage}% {t.relevance}</span>
                      </div>

                      {/* Rule-Based Eligibility Badge */}
                      {rec.eligibility && (
                        <div className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium flex items-center space-x-1 border ${
                          rec.eligibility.color === 'emerald' 
                            ? 'bg-emerald-50 text-[#2d6a4f] border-emerald-200' 
                            : rec.eligibility.color === 'amber'
                            ? 'bg-[#fdf4ee] text-[#d77435] border-[#d77435]/30'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}>
                          <ShieldCheck size={11} />
                          <span>{rec.eligibility.badge || rec.eligibility.status}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <p className="text-xs sm:text-sm text-[#66635f] line-clamp-2 mb-3.5 leading-relaxed">{rec.description}</p>
                  
                  {/* Explainable AI (XAI) Badge Box */}
                  {rec.why_recommended && rec.why_recommended.length > 0 && (
                    <div className="bg-white border border-[#e5dfd3] rounded-xl p-3 mb-2.5 text-xs space-y-1.5">
                      <div className="font-mono font-medium text-[#1a1614] flex items-center space-x-1.5 text-[10px] uppercase tracking-[0.1em]">
                        <Sparkles size={12} className="text-[#d77435]" />
                        <span>{t.whyRecommended}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {rec.why_recommended.map((reason, rIdx) => (
                          <span key={rIdx} className="bg-[#faf8f3] text-[#1a1614] border border-[#e5dfd3] px-2 py-0.5 rounded-full text-[11px] font-medium flex items-center space-x-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#d77435]"></span>
                            <span>{reason}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Multi-Criteria Eligibility Verification Matrix */}
                  {rec.eligibility && rec.eligibility.criteria && (
                    <div className="bg-white border border-[#e5dfd3] rounded-xl p-3 mb-3.5 text-xs">
                      <div className="flex items-center justify-between mb-2">
                        <div className="font-mono font-medium text-[#1a1614] text-[10px] uppercase tracking-[0.1em] flex items-center space-x-1.5">
                          <ShieldCheck size={12} className="text-[#2d6a4f]" />
                          <span>{t.eligibilityMatrix}</span>
                        </div>
                        <span className="font-mono text-[10px] font-medium text-[#66635f]">
                          {rec.eligibility.met_count}/{rec.eligibility.total_criteria} {t.criteriaPassed}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {rec.eligibility.criteria.map((crit, cIdx) => (
                          <div 
                            key={cIdx} 
                            className={`p-2 rounded-lg border text-[11px] flex items-start space-x-2 transition-colors ${
                              crit.met 
                                ? 'bg-[#faf8f3] border-[#e5dfd3] text-[#1a1614]' 
                                : 'bg-[#fdf4ee] border-[#d77435]/30 text-[#1a1614]'
                            }`}
                          >
                            <span className="mt-0.5 shrink-0">
                              {crit.met ? (
                                <CheckCircle2 size={12} className="text-[#2d6a4f]" />
                              ) : (
                                <Clock size={12} className="text-[#d77435]" />
                              )}
                            </span>
                            <div className="leading-tight">
                              <div className="font-semibold text-[#1a1614]">{crit.name}</div>
                              <div className="text-[#66635f] text-[10px] mt-0.5">{crit.detail}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-dashed border-[#e5dfd3]">
                    <div className="flex flex-wrap gap-1.5">
                      {(rec.tags || '').split(',').filter(Boolean).slice(0, 3).map((tag, i) => (
                        <span key={i} className="bg-white text-[#66635f] border border-[#e5dfd3] px-2 py-0.5 rounded-md font-mono text-[10px]">
                          {tag.trim()}
                        </span>
                      ))}
                    </div>

                    {(() => {
                      const portal = getOfficialSchemePortal(rec);
                      return (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedSchemeForModal(rec)}
                            className="text-xs font-medium bg-white hover:bg-[#f4f1ea] text-[#1a1614] border border-[#e5dfd3] px-3 py-2 rounded-xl flex items-center space-x-1.5 transition-all cursor-pointer"
                            title="Inspect mathematical cosine similarity, vector angle, and token weights"
                          >
                            <Sparkles size={13} className="text-[#d77435]" />
                            <span>Inspect AI</span>
                          </button>
                          <a
                            href={portal.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-medium bg-[#1a1614] hover:bg-[#26211e] text-[#fafbf7] px-4 py-2 rounded-full flex items-center space-x-2 transition-all cursor-pointer"
                            title={`Apply on official government portal: ${portal.portalName}`}
                          >
                            <span>Apply Now</span>
                            <ExternalLink size={13} className="text-[#d77435]" />
                          </a>
                          <span className="font-mono text-[10px] text-[#66635f] hidden sm:inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-full bg-white border border-[#e5dfd3]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#2d6a4f]"></span>
                            <span className="truncate max-w-[140px]">{portal.portalName}</span>
                          </span>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

          {/* Tab 4: Why AI? (AI vs SQL Comparative Benchmark) */}
          {activeTab === 'benchmark' && (
            <div id="benchmark-section" className="w-full">
              <AIvsSQLBenchmark />
            </div>
          )}
        </>
      )}

      {/* Explainable AI Decision Inspector Modal */}
      {selectedSchemeForModal && (
        <AIDecisionModal
          scheme={selectedSchemeForModal}
          farmer={profile}
          onClose={() => setSelectedSchemeForModal(null)}
        />
      )}
    </div>
  );
};

export default FarmerDashboard;
