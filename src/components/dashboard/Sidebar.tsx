import { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, BookOpen, Settings, HelpCircle, LogOut, Layers, User, X, ChevronDown, ChevronRight } from 'lucide-react';
import { cn } from '@/utils/cn';
import logoImg from '@/assets/images/logo.png';
import { useAuth } from '@/hooks/useAuth';
import { modulesService } from '@/features/modules/services/modules.service';
import type { TrainingCategory } from '@/features/modules/types';

const MAIN_NAV = [
  { label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard', end: true },
  { 
    label: 'Training', 
    icon: BookOpen, 
    href: '/dashboard/training',
    // subItems for Training are now handled dynamically
  },
  { 
    label: 'Career Coach', 
    icon: Layers, 
    href: '/dashboard/career-coach',
    subItems: [
      { label: 'Reports', href: '/dashboard/career-coach/reports' }
    ]
  },
  { label: 'Product Training', icon: User, href: '/dashboard/product-training' },
];

const SETTINGS_NAV = [
  { label: 'Settings', icon: Settings, href: '/dashboard/settings' },
  { label: 'Help Center', icon: HelpCircle, href: '/dashboard/help' },
];

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({ isOpen = false, onClose }: SidebarProps) {
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const [categories, setCategories] = useState<TrainingCategory[]>([]);
  const [isTrainingOpen, setIsTrainingOpen] = useState(true); // Open by default
  const [expandedModuleId, setExpandedModuleId] = useState<string | null>(null);

  useEffect(() => {
    const fetchCategories = async () => {
      const data = await modulesService.getCategories();
      setCategories(data);
    };
    fetchCategories();
  }, []);

  const mockName = localStorage.getItem('mock_user_name');
  const mockEmail = localStorage.getItem('mock_user_email');
  const displayName = user?.name || mockName || 'TFG User';
  const displayEmail = user?.email || mockEmail || 'user@tfg.com';
  const initial = displayName.charAt(0).toUpperCase();

  // Close sidebar on link click (mobile)
  const handleNavClick = () => {
    if (onClose) onClose();
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div 
          className="md:hidden fixed inset-0 bg-black/60 z-40 backdrop-blur-sm transition-opacity"
          onClick={onClose}
        />
      )}

      <aside className={cn(
        "w-[260px] bg-[#1D1F4C] h-screen flex flex-col fixed left-0 top-0 z-50 shadow-2xl overflow-hidden transition-transform duration-300 ease-in-out",
        isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
      )}>
        {/* Background decoration */}
        <div className="absolute inset-0 pointer-events-none opacity-20">
          <div className="absolute top-[-10%] left-[-10%] w-[300px] h-[300px] bg-[#FFD600] rounded-full blur-[100px]" />
        </div>

        {/* Logo & Close Button */}
        <div className="h-16 md:h-24 flex items-center justify-between px-6 border-b border-white/10 relative z-10 shrink-0">
          <img src={logoImg} alt="TFG Logo" className="h-8 md:h-9 w-auto object-contain" />
          <button 
            onClick={onClose} 
            className="md:hidden text-slate-400 hover:text-white p-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-6 md:py-8 space-y-6 md:space-y-8 overflow-y-auto relative z-10 custom-scrollbar">
          <div className="space-y-1.5 md:space-y-2">
            {MAIN_NAV.map((item) => {
              const isTraining = item.label === 'Training';

              return (
                <div key={item.label} className="flex flex-col">
                  {isTraining ? (
                    <div className="flex items-center justify-between w-full">
                      <NavLink
                        to={item.href}
                        end={item.end}
                        onClick={() => {
                          setIsTrainingOpen(true);
                          handleNavClick();
                        }}
                        className={({ isActive }) =>
                          cn(
                            "flex-1 flex items-center gap-3 px-4 py-3 rounded-xl text-[14px] md:text-[15px] font-semibold transition-all duration-300",
                            isActive 
                              ? "bg-[#FFD600]/15 text-[#FFD600]" 
                              : "text-slate-300 hover:bg-white/5 hover:text-white"
                          )
                        }
                      >
                        <item.icon className={cn("w-5 h-5", "transition-transform duration-300")} />
                        <span>{item.label}</span>
                      </NavLink>
                      <button 
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setIsTrainingOpen(!isTrainingOpen);
                        }}
                        className="p-2 mr-1 text-slate-400 hover:text-white transition-colors absolute right-4"
                      >
                        {isTrainingOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      </button>
                    </div>
                  ) : (
                    <NavLink
                      to={item.href}
                      end={item.end}
                      onClick={handleNavClick}
                      className={({ isActive }) =>
                        cn(
                          "flex items-center gap-3 px-4 py-3 rounded-xl text-[14px] md:text-[15px] font-semibold transition-all duration-300",
                          isActive 
                            ? "bg-[#FFD600]/15 text-[#FFD600]" 
                            : "text-slate-300 hover:bg-white/5 hover:text-white"
                        )
                      }
                    >
                      <item.icon className={cn("w-5 h-5", "transition-transform duration-300")} />
                      <span>{item.label}</span>
                    </NavLink>
                  )}
                  
                  {/* Dynamic Sub Items for Training */}
                  {isTraining && isTrainingOpen && (
                    <div className="ml-8 mt-1 space-y-1 border-l-2 border-white/10 pl-3">
                      {categories.map(category => (
                        <div key={category.id} className="flex flex-col">
                          <button
                            onClick={() => {
                              setExpandedModuleId(prev => prev === category.id ? null : category.id);
                              navigate(`/dashboard/training/${category.id}`);
                              handleNavClick();
                            }}
                            className={cn(
                              "flex items-center justify-between px-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-200 w-full text-left",
                              expandedModuleId === category.id
                                ? "text-[#FFD600] bg-[#FFD600]/10"
                                : "text-slate-400 hover:text-white hover:bg-white/5"
                            )}
                          >
                            <div className="flex items-center gap-2.5 truncate">
                              <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60 shrink-0" />
                              <span className="truncate">{category.title}</span>
                            </div>
                            {expandedModuleId === category.id ? (
                              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                            )}
                          </button>

                          {/* Level 3: Submodules */}
                          {expandedModuleId === category.id && category.subModules && (
                            <div className="ml-4 mt-1 space-y-0.5 border-l-2 border-white/5 pl-2 mb-2">
                              {category.subModules.map((sub, idx) => (
                                <NavLink
                                  key={sub.id || idx}
                                  to={`/dashboard/simulation/${category.id}?sub=${idx}`}
                                  onClick={handleNavClick}
                                  className={cn(
                                    "flex items-center gap-2 px-2 py-1.5 rounded-md text-[12px] font-medium transition-all duration-200 text-slate-500 hover:text-slate-300 hover:bg-white/5"
                                  )}
                                >
                                  <span className="w-1 h-1 rounded-full bg-current opacity-40 shrink-0" />
                                  <span className="truncate">{sub.title}</span>
                                </NavLink>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                      
                      <NavLink
                        to="/dashboard/training/reports"
                        onClick={handleNavClick}
                        className={({ isActive }) =>
                          cn(
                            "flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-200 mt-2",
                            isActive
                              ? "text-[#FFD600] bg-[#FFD600]/10"
                              : "text-slate-400 hover:text-white hover:bg-white/5"
                          )
                        }
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60 shrink-0" />
                        Reports
                      </NavLink>
                    </div>
                  )}

                  {/* Normal Sub Items */}
                  {!isTraining && item.subItems && (
                    <div className="ml-8 mt-1 space-y-0.5 border-l-2 border-white/10 pl-3">
                      {item.subItems.map(subItem => (
                        <NavLink
                          key={subItem.label}
                          to={subItem.href}
                          onClick={handleNavClick}
                          className={({ isActive }) =>
                            cn(
                              "flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-200",
                              isActive
                                ? "text-[#FFD600] bg-[#FFD600]/10"
                                : "text-slate-400 hover:text-white hover:bg-white/5"
                            )
                          }
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60 shrink-0" />
                          {subItem.label}
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div>
            <h4 className="px-4 text-xs font-bold text-slate-400 mb-3 md:mb-4 tracking-widest uppercase">Settings</h4>
            <div className="space-y-1.5 md:space-y-2">
              {SETTINGS_NAV.map((item) => (
                <NavLink
                  key={item.label}
                  to={item.href}
                  onClick={handleNavClick}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-3 px-4 py-3 rounded-xl text-[14px] md:text-[15px] font-semibold transition-all duration-300",
                      isActive 
                        ? "bg-[#FFD600]/15 text-[#FFD600]" 
                        : "text-slate-300 hover:bg-white/5 hover:text-white"
                    )
                  }
                >
                  <item.icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
              <button 
                onClick={() => {
                  if (onClose) onClose();
                  logout();
                  navigate('/login');
                }}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-[14px] md:text-[15px] font-semibold text-red-400 hover:bg-red-400/10 transition-colors w-full text-left mt-2"
              >
                <LogOut className="w-5 h-5" />
                Log Out
              </button>
            </div>
          </div>
        </nav>

        {/* User Profile */}
        <div className="p-4 md:p-6 border-t border-white/10 bg-black/10 relative z-10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#FFD600] text-[#1D1F4C] flex items-center justify-center shrink-0 font-bold text-base md:text-lg shadow-sm">
              {initial}
            </div>
            <div className="flex flex-col w-full overflow-hidden">
              <span className="text-sm font-bold text-white truncate">{displayName}</span>
              <span className="text-xs text-slate-400 truncate" title={displayEmail}>{displayEmail}</span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
