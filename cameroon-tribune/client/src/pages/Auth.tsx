import { useState } from "react";
import {
  Mail, Lock, Eye, EyeOff, Phone, User, ArrowLeft,
  CheckCircle2, Shield, ChevronRight, AlertCircle, Loader2
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Link } from "wouter";

/**
 * PAGE CONNEXION / INSCRIPTION
 * Distincte du processus d'abonnement
 *
 * 3 vues :
 * - "login"    → Formulaire de connexion
 * - "register" → Formulaire d'inscription
 * - "forgot"   → Récupération de mot de passe
 *
 * Design : split layout desktop (visuel gauche + form droite)
 * Mobile : formulaire seul, fond subtil
 */

const HERO_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-politique-3dmpbJ6hUFSJYkDX7V5qA5.webp";

type AuthView = "login" | "register" | "forgot" | "forgot-sent" | "login-success" | "register-success";

export default function Auth() {
  const [view, setView] = useState<AuthView>("login");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Login form
  const [loginForm, setLoginForm] = useState({ email: "", password: "", remember: false });
  // Register form
  const [registerForm, setRegisterForm] = useState({
    firstName: "", lastName: "", email: "", phone: "", password: "", confirmPassword: "", acceptTerms: false, newsletter: true,
  });
  // Forgot form
  const [forgotEmail, setForgotEmail] = useState("");

  const switchView = (v: AuthView) => {
    setView(v);
    setShowPassword(false);
    setShowConfirmPassword(false);
    setLoading(false);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => { setLoading(false); switchView("login-success"); }, 1500);
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => { setLoading(false); switchView("register-success"); }, 1500);
  };

  const handleForgot = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => { setLoading(false); switchView("forgot-sent"); }, 1500);
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />

      <main className="flex-1">
        <div className="min-h-[calc(100vh-180px)] flex">

          {/* ═══ LEFT PANEL — Visuel (desktop only) ═══ */}
          <div className="hidden lg:flex lg:w-[45%] xl:w-[48%] relative overflow-hidden">
            <div className="absolute inset-0">
              <img src={HERO_IMG} alt="" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#066833]/95 via-[#066833]/70 to-[#066833]/40" />
            </div>
            <div className="relative z-10 flex flex-col justify-between p-10 xl:p-14 w-full">
              {/* Middle */}
              <div className="my-auto">
                <h2 className="text-3xl xl:text-4xl font-black text-white leading-tight mb-6">
                  L'information de référence,<br />
                  <span className="text-[#E8C21A]">à portée de main.</span>
                </h2>
                <p className="text-green-100 text-base leading-relaxed mb-8 max-w-md">
                  Connectez-vous pour accéder à votre espace personnel, gérer vos abonnements et profiter de l'expérience Cameroon Tribune.
                </p>
                <div className="space-y-3">
                  {[
                    "Accédez à vos articles sauvegardés",
                    "Gérez votre abonnement et vos préférences",
                    "Participez aux discussions et commentaires",
                    "Recevez des alertes personnalisées",
                  ].map((item) => (
                    <div key={item} className="flex items-center gap-3 text-white/90 text-sm">
                      <CheckCircle2 className="w-4 h-4 text-[#E8C21A] flex-shrink-0" />
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom */}
              <div className="flex items-center gap-2 text-green-200 text-xs">
                <Shield className="w-4 h-4" />
                <span>Vos données sont protégées conformément à la loi camerounaise sur la protection des données personnelles.</span>
              </div>
            </div>
          </div>

          {/* ═══ RIGHT PANEL — Formulaires ═══ */}
          <div className="flex-1 flex items-center justify-center px-4 sm:px-8 py-10 bg-[#F8F8F5] lg:bg-white">
            <div className="w-full max-w-[440px]">

              {/* ─── CONNEXION ─── */}
              {view === "login" && (
                <div>
                  <h1 className="text-2xl sm:text-3xl font-black text-[#1D2939] mb-2">Connexion</h1>
                  <p className="text-sm text-[#475467] mb-8">
                    Accédez à votre espace Cameroon Tribune.
                  </p>

                  {/* Social login */}
                  <div className="space-y-3 mb-6">
                    <button className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium text-[#1D2939]">
                      <svg className="w-5 h-5" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                      Continuer avec Google
                    </button>
                    <button className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-[#1877F2] hover:bg-[#166FE5] rounded-lg transition-colors text-sm font-medium text-white">
                      <svg className="w-5 h-5 fill-white" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                      Continuer avec Facebook
                    </button>
                  </div>

                  {/* Divider */}
                  <div className="flex items-center gap-4 mb-6">
                    <div className="flex-1 h-px bg-gray-200" />
                    <span className="text-xs text-[#667085] font-medium">ou par e-mail</span>
                    <div className="flex-1 h-px bg-gray-200" />
                  </div>

                  {/* Login form */}
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-[#1D2939] mb-1.5">Adresse e-mail</label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085]" />
                        <input
                          type="email" required
                          value={loginForm.email}
                          onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                          placeholder="votre@email.com"
                          className="w-full pl-11 pr-4 py-3 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43] focus:border-transparent transition-all"
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-sm font-medium text-[#1D2939]">Mot de passe</label>
                        <button type="button" onClick={() => switchView("forgot")} className="text-xs text-[#0A8A43] font-bold hover:underline">
                          Mot de passe oublié ?
                        </button>
                      </div>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085]" />
                        <input
                          type={showPassword ? "text" : "password"} required
                          value={loginForm.password}
                          onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                          placeholder="Votre mot de passe"
                          className="w-full pl-11 pr-12 py-3 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43] focus:border-transparent transition-all"
                        />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#1D2939] transition-colors">
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={loginForm.remember}
                        onChange={(e) => setLoginForm({ ...loginForm, remember: e.target.checked })}
                        className="w-4 h-4 rounded border-gray-300 text-[#0A8A43] focus:ring-[#0A8A43]"
                      />
                      <span className="text-sm text-[#475467]">Se souvenir de moi</span>
                    </label>

                    <button
                      type="submit" disabled={loading}
                      className="w-full py-3.5 bg-[#0A8A43] hover:bg-[#066833] disabled:bg-[#0A8A43]/60 text-white font-bold rounded-lg transition-colors shadow-md flex items-center justify-center gap-2"
                    >
                      {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Connexion...</> : "Se connecter"}
                    </button>
                  </form>

                  <p className="text-sm text-[#475467] text-center mt-6">
                    Pas encore de compte ?{" "}
                    <button onClick={() => switchView("register")} className="text-[#0A8A43] font-bold hover:underline">
                      Créer un compte
                    </button>
                  </p>

                  <div className="mt-6 pt-5 border-t border-gray-200 text-center">
                    <p className="text-xs text-[#667085] mb-2">Vous souhaitez vous abonner ?</p>
                    <Link href="/subscription" className="inline-flex items-center gap-1.5 text-sm font-bold text-[#F21F26] hover:underline">
                      Découvrir nos offres d'abonnement <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              )}

              {/* ─── INSCRIPTION ─── */}
              {view === "register" && (
                <div>
                  <button onClick={() => switchView("login")} className="flex items-center gap-1.5 text-sm text-[#667085] hover:text-[#0A8A43] mb-5 transition-colors">
                    <ArrowLeft className="w-4 h-4" /> Retour à la connexion
                  </button>

                  <h1 className="text-2xl sm:text-3xl font-black text-[#1D2939] mb-2">Créer un compte</h1>
                  <p className="text-sm text-[#475467] mb-8">
                    Rejoignez la communauté Cameroon Tribune. C'est gratuit.
                  </p>

                  {/* Social register */}
                  <div className="grid grid-cols-2 gap-3 mb-6">
                    <button className="flex items-center justify-center gap-2 px-3 py-2.5 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium text-[#1D2939]">
                      <svg className="w-4 h-4" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                      Google
                    </button>
                    <button className="flex items-center justify-center gap-2 px-3 py-2.5 bg-[#1877F2] hover:bg-[#166FE5] rounded-lg transition-colors text-sm font-medium text-white">
                      <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                      Facebook
                    </button>
                  </div>

                  <div className="flex items-center gap-4 mb-6">
                    <div className="flex-1 h-px bg-gray-200" />
                    <span className="text-xs text-[#667085] font-medium">ou par e-mail</span>
                    <div className="flex-1 h-px bg-gray-200" />
                  </div>

                  {/* Register form */}
                  <form onSubmit={handleRegister} className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-[#1D2939] mb-1.5">Prénom *</label>
                        <div className="relative">
                          <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085]" />
                          <input
                            type="text" required
                            value={registerForm.firstName}
                            onChange={(e) => setRegisterForm({ ...registerForm, firstName: e.target.value })}
                            placeholder="Jean"
                            className="w-full pl-11 pr-3 py-3 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43] focus:border-transparent transition-all"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-[#1D2939] mb-1.5">Nom *</label>
                        <input
                          type="text" required
                          value={registerForm.lastName}
                          onChange={(e) => setRegisterForm({ ...registerForm, lastName: e.target.value })}
                          placeholder="Kamga"
                          className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43] focus:border-transparent transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-[#1D2939] mb-1.5">Adresse e-mail *</label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085]" />
                        <input
                          type="email" required
                          value={registerForm.email}
                          onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                          placeholder="jean.kamga@email.com"
                          className="w-full pl-11 pr-4 py-3 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43] focus:border-transparent transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-[#1D2939] mb-1.5">Téléphone *</label>
                      <div className="flex gap-2">
                        <span className="px-3 py-3 bg-gray-50 border border-gray-300 rounded-lg text-sm text-[#475467] flex-shrink-0 font-medium">+237</span>
                        <div className="relative flex-1">
                          <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085]" />
                          <input
                            type="tel" required
                            value={registerForm.phone}
                            onChange={(e) => setRegisterForm({ ...registerForm, phone: e.target.value })}
                            placeholder="6XX XXX XXX"
                            className="w-full pl-11 pr-4 py-3 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43] focus:border-transparent transition-all"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-[#1D2939] mb-1.5">Mot de passe *</label>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085]" />
                        <input
                          type={showPassword ? "text" : "password"} required minLength={8}
                          value={registerForm.password}
                          onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                          placeholder="Minimum 8 caractères"
                          className="w-full pl-11 pr-12 py-3 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43] focus:border-transparent transition-all"
                        />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#1D2939] transition-colors">
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      {/* Password strength indicator */}
                      {registerForm.password.length > 0 && (
                        <div className="mt-2 space-y-1.5">
                          <div className="flex gap-1">
                            {[1, 2, 3, 4].map((level) => {
                              const strength = registerForm.password.length >= 12 ? 4 : registerForm.password.length >= 8 ? 3 : registerForm.password.length >= 6 ? 2 : 1;
                              return (
                                <div
                                  key={level}
                                  className="flex-1 h-1 rounded-full transition-colors"
                                  style={{
                                    backgroundColor: level <= strength
                                      ? strength === 1 ? "#F21F26" : strength === 2 ? "#E8C21A" : strength === 3 ? "#1FA9E1" : "#0A8A43"
                                      : "#E4E7EC",
                                  }}
                                />
                              );
                            })}
                          </div>
                          <p className="text-[10px] text-[#667085]">
                            {registerForm.password.length < 6 ? "Trop court" : registerForm.password.length < 8 ? "Faible" : registerForm.password.length < 12 ? "Correct" : "Fort"}
                          </p>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-[#1D2939] mb-1.5">Confirmer le mot de passe *</label>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085]" />
                        <input
                          type={showConfirmPassword ? "text" : "password"} required minLength={8}
                          value={registerForm.confirmPassword}
                          onChange={(e) => setRegisterForm({ ...registerForm, confirmPassword: e.target.value })}
                          placeholder="Retapez votre mot de passe"
                          className="w-full pl-11 pr-12 py-3 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43] focus:border-transparent transition-all"
                        />
                        <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#1D2939] transition-colors">
                          {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      {registerForm.confirmPassword.length > 0 && registerForm.password !== registerForm.confirmPassword && (
                        <p className="text-xs text-[#F21F26] mt-1 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" /> Les mots de passe ne correspondent pas
                        </p>
                      )}
                    </div>

                    <div className="space-y-3 pt-1">
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox" required
                          checked={registerForm.acceptTerms}
                          onChange={(e) => setRegisterForm({ ...registerForm, acceptTerms: e.target.checked })}
                          className="mt-0.5 w-4 h-4 rounded border-gray-300 text-[#0A8A43] focus:ring-[#0A8A43]"
                        />
                        <span className="text-xs text-[#475467] leading-relaxed">
                          J'accepte les <Link href="/cgu" className="underline text-[#0A8A43] font-medium">Conditions Generales d'Utilisation</Link> et la <Link href="/privacy" className="underline text-[#0A8A43] font-medium">Politique de Confidentialite</Link> de la SOPECAM. *
                        </span>
                      </label>
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={registerForm.newsletter}
                          onChange={(e) => setRegisterForm({ ...registerForm, newsletter: e.target.checked })}
                          className="mt-0.5 w-4 h-4 rounded border-gray-300 text-[#0A8A43] focus:ring-[#0A8A43]"
                        />
                        <span className="text-xs text-[#475467] leading-relaxed">
                          Je souhaite recevoir la newsletter quotidienne de Cameroon Tribune (facultatif)
                        </span>
                      </label>
                    </div>

                    <button
                      type="submit" disabled={loading || (registerForm.password !== registerForm.confirmPassword && registerForm.confirmPassword.length > 0)}
                      className="w-full py-3.5 bg-[#0A8A43] hover:bg-[#066833] disabled:bg-[#0A8A43]/60 text-white font-bold rounded-lg transition-colors shadow-md flex items-center justify-center gap-2"
                    >
                      {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Création...</> : "Créer mon compte"}
                    </button>
                  </form>

                  <p className="text-sm text-[#475467] text-center mt-6">
                    Déjà un compte ?{" "}
                    <button onClick={() => switchView("login")} className="text-[#0A8A43] font-bold hover:underline">
                      Se connecter
                    </button>
                  </p>
                </div>
              )}

              {/* ─── MOT DE PASSE OUBLIÉ ─── */}
              {view === "forgot" && (
                <div>
                  <button onClick={() => switchView("login")} className="flex items-center gap-1.5 text-sm text-[#667085] hover:text-[#0A8A43] mb-5 transition-colors">
                    <ArrowLeft className="w-4 h-4" /> Retour à la connexion
                  </button>

                  <div className="w-14 h-14 bg-[#0A8A43]/10 rounded-full flex items-center justify-center mb-5">
                    <Lock className="w-7 h-7 text-[#0A8A43]" />
                  </div>

                  <h1 className="text-2xl font-black text-[#1D2939] mb-2">Mot de passe oublié ?</h1>
                  <p className="text-sm text-[#475467] mb-8 leading-relaxed">
                    Entrez l'adresse e-mail associée à votre compte. Nous vous enverrons un lien pour réinitialiser votre mot de passe.
                  </p>

                  <form onSubmit={handleForgot} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-[#1D2939] mb-1.5">Adresse e-mail</label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085]" />
                        <input
                          type="email" required
                          value={forgotEmail}
                          onChange={(e) => setForgotEmail(e.target.value)}
                          placeholder="votre@email.com"
                          className="w-full pl-11 pr-4 py-3 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43] focus:border-transparent transition-all"
                        />
                      </div>
                    </div>
                    <button
                      type="submit" disabled={loading}
                      className="w-full py-3.5 bg-[#0A8A43] hover:bg-[#066833] disabled:bg-[#0A8A43]/60 text-white font-bold rounded-lg transition-colors shadow-md flex items-center justify-center gap-2"
                    >
                      {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Envoi...</> : "Envoyer le lien de réinitialisation"}
                    </button>
                  </form>
                </div>
              )}

              {/* ─── MOT DE PASSE OUBLIÉ — ENVOYÉ ─── */}
              {view === "forgot-sent" && (
                <div className="text-center">
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Mail className="w-10 h-10 text-[#0A8A43]" />
                  </div>
                  <h1 className="text-2xl font-black text-[#1D2939] mb-3">E-mail envoyé !</h1>
                  <p className="text-sm text-[#475467] mb-2 leading-relaxed">
                    Un lien de réinitialisation a été envoyé à
                  </p>
                  <p className="text-sm font-bold text-[#1D2939] mb-6">{forgotEmail || "votre adresse e-mail"}</p>
                  <p className="text-xs text-[#667085] mb-8 leading-relaxed max-w-sm mx-auto">
                    Vérifiez votre boîte de réception (et vos spams). Le lien est valide pendant 24 heures.
                  </p>
                  <button onClick={() => switchView("login")} className="inline-flex items-center gap-2 px-6 py-3 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold rounded-lg transition-colors">
                    <ArrowLeft className="w-4 h-4" /> Retour à la connexion
                  </button>
                  <p className="text-xs text-[#667085] mt-6">
                    Pas reçu ?{" "}
                    <button onClick={() => switchView("forgot")} className="text-[#0A8A43] font-bold hover:underline">
                      Renvoyer l'e-mail
                    </button>
                  </p>
                </div>
              )}

              {/* ─── CONNEXION RÉUSSIE ─── */}
              {view === "login-success" && (
                <div className="text-center">
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 relative">
                    <CheckCircle2 className="w-12 h-12 text-[#0A8A43]" />
                    <div className="absolute inset-0 rounded-full border-4 border-[#0A8A43]/20 animate-ping" />
                  </div>
                  <h1 className="text-2xl font-black text-[#1D2939] mb-3">Connexion réussie !</h1>
                  <p className="text-sm text-[#475467] mb-8">
                    Bienvenue, <strong className="text-[#0A8A43]">{loginForm.email || "utilisateur"}</strong>. Vous êtes maintenant connecté.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Link href="/" className="flex items-center justify-center gap-2 px-5 py-3 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold rounded-lg transition-colors shadow-md text-sm">
                      Aller à l'accueil
                    </Link>
                    <Link href="/account" className="flex items-center justify-center gap-2 px-5 py-3 bg-white border-2 border-[#0A8A43] text-[#0A8A43] font-bold rounded-lg hover:bg-green-50 transition-colors text-sm">
                      Mon espace
                    </Link>
                  </div>
                </div>
              )}

              {/* ─── INSCRIPTION RÉUSSIE ─── */}
              {view === "register-success" && (
                <div className="text-center">
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 relative">
                    <CheckCircle2 className="w-12 h-12 text-[#0A8A43]" />
                    <div className="absolute inset-0 rounded-full border-4 border-[#0A8A43]/20 animate-ping" />
                  </div>
                  <h1 className="text-2xl font-black text-[#1D2939] mb-3">Compte créé avec succès !</h1>
                  <p className="text-sm text-[#475467] mb-3 leading-relaxed">
                    Bienvenue dans la communauté Cameroon Tribune, <strong className="text-[#0A8A43]">{registerForm.firstName}</strong> !
                  </p>
                  <div className="bg-[#1FA9E1]/10 border border-[#1FA9E1]/20 rounded-lg p-4 mb-8 text-left">
                    <div className="flex items-start gap-3">
                      <Mail className="w-5 h-5 text-[#1FA9E1] flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-bold text-[#1D2939]">Vérifiez votre e-mail</p>
                        <p className="text-xs text-[#667085] mt-0.5">
                          Un e-mail de confirmation a été envoyé à <strong>{registerForm.email}</strong>. Cliquez sur le lien pour activer votre compte.
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                    <Link href="/" className="flex items-center justify-center gap-2 px-5 py-3 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold rounded-lg transition-colors shadow-md text-sm">
                      Commencer à lire
                    </Link>
                    <Link href="/subscription" className="flex items-center justify-center gap-2 px-5 py-3 bg-[#F21F26] hover:bg-[#C9171D] text-white font-bold rounded-lg transition-colors shadow-md text-sm">
                      Découvrir les abonnements
                    </Link>
                  </div>
                  <Link href="/account" className="text-sm text-[#0A8A43] font-bold hover:underline">
                    Accéder à mon espace →
                  </Link>
                </div>
              )}

            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
