import React, { useState, useEffect } from 'react';
import { X, Shield, Smartphone, MessageSquare, RefreshCw, AlertCircle, CheckCircle2, Cpu } from 'lucide-react';
import { auth } from './firebase';
import { multiFactor, TotpMultiFactorGenerator, PhoneAuthProvider, PhoneMultiFactorGenerator, RecaptchaVerifier, User } from 'firebase/auth';
import { QRCodeSVG } from 'qrcode.react';
import { PROVIDERS } from './providers';

interface SettingsModalProps {
  onClose: () => void;
  user: User;
}

export function SettingsModal({ onClose, user }: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'security' | 'support' | 'ai'>('security');
  const [preferredProvider, setPreferredProvider] = useState(() => localStorage.getItem('ai_provider') || 'gemini');
  
  // Security State
  const [totpSecret, setTotpSecret] = useState<any>(null);
  const [totpCode, setTotpCode] = useState('');
  const [phoneLine, setPhoneLine] = useState('');
  const [phoneCode, setPhoneCode] = useState('');
  const [phoneSession, setPhoneSession] = useState<any>(null);
  const [verificationId, setVerificationId] = useState('');
  const [mfaStatus, setMfaStatus] = useState<string>('');
  const [secLoading, setSecLoading] = useState(false);
  const [secError, setSecError] = useState<string | null>(null);
  
  // Support State
  const [reportText, setReportText] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [supLoading, setSupLoading] = useState(false);
  const [supError, setSupError] = useState<string | null>(null);

  // Load MFA enrolled status
  useEffect(() => {
    try {
      const enrolledFactors = multiFactor(user).enrolledFactors;
      if (enrolledFactors.length > 0) {
        setMfaStatus(enrolledFactors.map(f => f.factorId).join(', '));
      } else {
        setMfaStatus('None');
      }
    } catch (e) {}
  }, [user]);

  const initTotp = async () => {
    try {
      setSecLoading(true);
      setSecError(null);
      const multiFactorSession = await multiFactor(user).getSession();
      const tGenerator = TotpMultiFactorGenerator.generateSecret(multiFactorSession);
      setTotpSecret(tGenerator);
    } catch (err: any) {
      setSecError(err.message || 'Failed to initialize TOTP. Identity Platform may not be fully enabled.');
    } finally {
      setSecLoading(false);
    }
  };

  const enrollTotp = async () => {
    try {
      setSecLoading(true);
      setSecError(null);
      const mfaAssertion = TotpMultiFactorGenerator.assertionForEnrollment(totpSecret, totpCode);
      await multiFactor(user).enroll(mfaAssertion, 'Authenticator App');
      setMfaStatus('totp');
      setTotpSecret(null);
    } catch (err: any) {
      setSecError(err.message || 'Failed to verify TOTP code.');
    } finally {
      setSecLoading(false);
    }
  };

  const initPhone = async () => {
    if (!phoneLine) return setSecError("Enter a valid phone number with country code (e.g., +1234567890)");
    try {
      setSecLoading(true);
      setSecError(null);
      const recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', { size: 'invisible' });
      const multiFactorSession = await multiFactor(user).getSession();
      const phoneProvider = new PhoneAuthProvider(auth);
      const vId = await phoneProvider.verifyPhoneNumber({ phoneNumber: phoneLine, session: multiFactorSession }, recaptchaVerifier);
      setVerificationId(vId);
    } catch (err: any) {
      setSecError(err.message || 'Failed to send SMS. Ensure Phone Auth is enabled.');
    } finally {
      setSecLoading(false);
    }
  };

  const enrollPhone = async () => {
    try {
      setSecLoading(true);
      setSecError(null);
      const phoneAuthCredential = PhoneAuthProvider.credential(verificationId, phoneCode);
      const multiFactorAssertion = PhoneMultiFactorGenerator.assertion(phoneAuthCredential);
      await multiFactor(user).enroll(multiFactorAssertion, 'Phone Number');
      setMfaStatus(prev => prev === 'None' ? 'phone' : prev + ', phone');
      setVerificationId('');
    } catch (err: any) {
      setSecError(err.message || 'Failed to verify phone code.');
    } finally {
      setSecLoading(false);
    }
  };

  const handeSubmitReport = async () => {
    if (!reportText.trim()) return;
    setSupLoading(true);
    setSupError(null);
    setAiResponse('');
    
    try {
      const res = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ report: reportText })
      });
      if (!res.ok) throw new Error('Failed to submit report');
      const data = await res.json();
      setAiResponse(data.reply);
    } catch (err: any) {
      setSupError(err.message || 'An error occurred while submitting the report.');
    } finally {
      setSupLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-[#0A0B0E] border border-[#1F222B] w-full max-w-2xl shadow-2xl relative flex flex-col max-h-[90vh]">
        <div className="p-4 border-b border-[#1A1C23] flex justify-between items-center bg-[#07080B]">
          <h2 className="text-white font-mono uppercase tracking-widest text-sm font-bold flex items-center gap-2">
            Settings & Support
          </h2>
          <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="flex border-b border-[#1A1C23] bg-[#0F1117] shrink-0 overflow-x-auto custom-scrollbar">
          <button 
            className={`px-4 py-3 text-[11px] font-mono uppercase tracking-widest transition-colors flex justify-center items-center gap-2 whitespace-nowrap ${activeTab === 'security' ? 'text-red-400 border-b-2 border-red-500 bg-[#1A1C23]' : 'text-slate-500 hover:text-slate-300'}`}
            onClick={() => setActiveTab('security')}
          >
            <Shield className="w-4 h-4" /> Security (MFA)
          </button>
          <button 
            className={`px-4 py-3 text-[11px] font-mono uppercase tracking-widest transition-colors flex justify-center items-center gap-2 whitespace-nowrap ${activeTab === 'ai' ? 'text-red-400 border-b-2 border-red-500 bg-[#1A1C23]' : 'text-slate-500 hover:text-slate-300'}`}
            onClick={() => setActiveTab('ai')}
          >
            <Cpu className="w-4 h-4" /> AI Models
          </button>
          <button 
            className={`px-4 py-3 text-[11px] font-mono uppercase tracking-widest transition-colors flex justify-center items-center gap-2 whitespace-nowrap ${activeTab === 'support' ? 'text-red-400 border-b-2 border-red-500 bg-[#1A1C23]' : 'text-slate-500 hover:text-slate-300'}`}
            onClick={() => setActiveTab('support')}
          >
            <MessageSquare className="w-4 h-4" /> Feedback & Support
          </button>
        </div>

        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 text-sm bg-[#0A0B0E]">
          {activeTab === 'security' && (
            <div className="flex flex-col gap-8">
              <div>
                <h3 className="text-white font-mono text-xs uppercase tracking-widest mb-2 border-b border-[#1F222B] pb-2">Multi-Factor Authentication</h3>
                <p className="text-slate-400 text-xs mb-4">Current enrolled factors: <span className="text-white font-mono">{mfaStatus || 'None'}</span></p>
                {secError && (
                  <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 text-xs font-mono mb-4 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{secError}</span>
                  </div>
                )}
              </div>

              {/* Authenticator App */}
              <div className="bg-[#0F1117] p-5 border border-[#1F222B]">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 rounded bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                    <Shield className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-white font-medium text-sm">Google Authenticator</h4>
                    <p className="text-slate-500 text-xs mt-0.5">Protect your account with TOTP</p>
                  </div>
                </div>
                
                {!totpSecret ? (
                  <button onClick={initTotp} disabled={secLoading} className="bg-[#1A1C23] hover:bg-[#2A2E39] text-white text-[10px] uppercase tracking-widest font-mono px-4 py-2 border border-[#2A2E39] transition-colors disabled:opacity-50">
                    Set up Authenticator
                  </button>
                ) : (
                  <div className="space-y-4">
                    <div className="bg-white p-2 inline-block rounded-sm">
                       {/* QRCode SVG component expects URL */}
                       <QRCodeSVG value={totpSecret.generateQrCodeUrl(user.email, "Content AI")} size={150} />
                    </div>
                    <p className="text-xs text-slate-400">Scan this QR code with your Authenticator app, then enter the 6-digit code below.</p>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder="6-digit code" 
                        value={totpCode}
                        onChange={e => setTotpCode(e.target.value)}
                        className="bg-[#0A0B0E] border border-[#1F222B] px-3 py-2 text-white outline-none w-32 font-mono text-sm"
                      />
                      <button onClick={enrollTotp} disabled={secLoading || totpCode.length < 6} className="bg-red-600 hover:bg-red-700 text-white text-xs font-mono uppercase tracking-widest px-4 transition-colors disabled:opacity-50">
                        Verify
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Phone OTP */}
              <div className="bg-[#0F1117] p-5 border border-[#1F222B]">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 rounded bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-white font-medium text-sm">Phone Number</h4>
                    <p className="text-slate-500 text-xs mt-0.5">Alternative verification via SMS</p>
                  </div>
                </div>

                <div id="recaptcha-container"></div>
                
                {!verificationId ? (
                  <div className="flex flex-col gap-3">
                    <input 
                      type="tel" 
                      placeholder="+1 234 567 8900" 
                      value={phoneLine}
                      onChange={e => setPhoneLine(e.target.value)}
                      className="bg-[#0A0B0E] border border-[#1F222B] px-3 py-2 text-white outline-none max-w-xs font-mono text-sm"
                    />
                    <button onClick={initPhone} disabled={secLoading || !phoneLine} className="bg-[#1A1C23] hover:bg-[#2A2E39] text-white text-[10px] uppercase tracking-widest font-mono px-4 py-2 border border-[#2A2E39] transition-colors disabled:opacity-50 w-max">
                      Send SMS Code
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-400">A verification code was sent to {phoneLine}. Enter it below.</p>
                    <div className="flex gap-2">
                       <input 
                        type="text" 
                        placeholder="SMS code" 
                        value={phoneCode}
                        onChange={e => setPhoneCode(e.target.value)}
                        className="bg-[#0A0B0E] border border-[#1F222B] px-3 py-2 text-white outline-none w-32 font-mono text-sm"
                      />
                      <button onClick={enrollPhone} disabled={secLoading || phoneCode.length < 4} className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-mono uppercase tracking-widest px-4 transition-colors disabled:opacity-50">
                        Verify
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'ai' && (
            <div className="flex flex-col gap-6">
              <div>
                <h3 className="text-white font-mono text-xs uppercase tracking-widest mb-2 border-b border-[#1F222B] pb-2">Active AI Model</h3>
                <p className="text-slate-400 text-xs mb-6">
                  Select the underlying AI model for optimization and content generation. Fast/Free models are recommended for rapid prototyping.
                </p>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PROVIDERS.map(p => (
                    <button
                      key={p.id}
                      onClick={() => {
                        setPreferredProvider(p.id);
                        localStorage.setItem('ai_provider', p.id);
                      }}
                      className={`text-left p-4 border transition-colors flex items-center gap-3 \${preferredProvider === p.id ? 'bg-[#1A1C23] border-red-500 text-white' : 'bg-[#0F1117] border-[#1F222B] text-slate-400 hover:border-[#2A2E39] hover:text-slate-200'}`}
                    >
                      <Cpu className={`w-5 h-5 \${preferredProvider === p.id ? 'text-red-500' : 'text-slate-500'}`} />
                      <div>
                        <div className="font-mono text-xs uppercase font-bold">{p.name}</div>
                        <div className="text-[10px] opacity-70 mt-0.5">
                          {p.id === 'groq' ? 'Highest Speed / Free Tier' : 
                           p.id === 'grok' ? 'Creative / Real-Time Data' :
                           p.id === 'anthropic' ? 'High Quality Reasoning' :
                           p.id === 'openai' ? 'Balanced Quality & Speed' : 'Default Platform Model'}
                        </div>
                      </div>
                      {preferredProvider === p.id && <CheckCircle2 className="w-4 h-4 ml-auto text-red-500" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'support' && (
            <div className="flex flex-col gap-4">
               <div>
                  <h3 className="text-white font-mono text-xs uppercase tracking-widest mb-2 border-b border-[#1F222B] pb-2">Report an Issue</h3>
                  <p className="text-slate-400 text-xs">Describe any bugs or issues you're experiencing. Our AI support agent will analyze your report and provide immediate troubleshooting steps.</p>
               </div>
               
               {supError && (
                 <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 text-xs font-mono mb-2 flex items-start gap-2">
                   <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                   <span>{supError}</span>
                 </div>
               )}

               <textarea 
                 value={reportText}
                 onChange={(e) => setReportText(e.target.value)}
                 placeholder="E.g., I cannot connect my YouTube account... or The dashboard is slow when generating scripts..."
                 className="w-full h-32 bg-[#0F1117] border border-[#1F222B] p-4 text-white text-sm outline-none focus:border-red-500/50 resize-none font-sans"
               />
               
               <button 
                 onClick={handeSubmitReport}
                 disabled={supLoading || !reportText.trim()}
                 className="bg-red-600 hover:bg-red-500 text-white disabled:bg-[#1A1C23] disabled:text-slate-600 border border-red-700 disabled:border-[#1F222B] font-mono text-xs uppercase tracking-widest py-3 flex items-center justify-center gap-2 transition-colors"
               >
                 {supLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <><MessageSquare className="w-4 h-4" /> Analyze Issue</>}
               </button>

               {aiResponse && (
                 <div className="mt-4 bg-[#0F1117] border border-[#1F222B] p-5">
                   <div className="flex items-center gap-2 text-green-400 mb-3 font-mono text-xs tracking-widest uppercase">
                     <CheckCircle2 className="w-4 h-4" /> AI Support Response
                   </div>
                   <div className="prose prose-invert prose-sm max-w-none text-slate-300">
                     {aiResponse.split('\\n').map((para, i) => <p key={i} className="mb-2 last:mb-0">{para}</p>)}
                   </div>
                 </div>
               )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
