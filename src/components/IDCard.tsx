import React from 'react';
import { Student, SchoolInfo, DEFAULT_CARD_COLORS } from '../types';
import { QRGenerator } from './QRGenerator';
import { BarcodeGenerator } from './BarcodeGenerator';
import { formatDateDisplay } from '../lib/utils';

interface IDCardProps {
  student: Student;
  schoolInfo: SchoolInfo;
  showCuttingMarks?: boolean;
}

export const IDCard: React.FC<IDCardProps> = React.memo(({ student, schoolInfo, showCuttingMarks = true }) => {
  const formatDate = (dateStr?: string) => {
    return formatDateDisplay(dateStr);
  };

  const formatFirstName = (name?: string) => {
    if (!name) return '';
    return name
      .trim()
      .split(/([\s-]+)/)
      .map(part => {
        if (/^[\s-]+$/.test(part)) return part;
        return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
      })
      .join('');
  };

  const colors = { ...DEFAULT_CARD_COLORS, ...schoolInfo.cardColors };

  const bgTemplate = colors.bgTemplate || 'guilloche';
  const bgOpacity = colors.bgOpacity !== undefined ? colors.bgOpacity / 100 : 0.04;

  const HEADER_BG = colors.headerBg;
  const HEADER_TEXT = colors.headerText;
  const FOOTER_BAR = colors.footerBar;
  const MATRICULE_COLOR = colors.matriculeText;
  const GRAY_LABEL = '#9ca3af';
  const GRAY_VALUE = '#1f2937';
  const GRAY_BG = '#f3f4f6';
  const GRAY_BORDER = '#d1d5db';

  const labelStyle = {
    fontSize: 5.5,
    color: '#64748b',
    textTransform: 'uppercase' as const,
    fontWeight: '800',
    letterSpacing: '0.08em',
    marginBottom: 1.5,
    lineHeight: 1,
  };

  const valueStyle = {
    fontSize: 8.5,
    fontWeight: '800' as const,
    color: '#0f172a',
    lineHeight: 1.1,
  };

  return (
    <div style={{
      position: 'relative',
      backgroundColor: '#ffffff',
      border: '1px solid #e2e8f0',
      overflow: 'hidden',
      width: '350px',
      height: '205px',
      fontFamily: "'Plus Jakarta Sans', 'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.04)',
      borderRadius: 0,
    }}>

      {/* Header */}
      <div style={{
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: HEADER_BG,
        color: HEADER_TEXT,
        padding: '5px 10px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        height: 48,
        boxSizing: 'border-box',
        zIndex: 2,
      }}>
        {/* Motif décoratif dans le coin droit du header avec dégradé léger */}
        {colors.headerPattern && colors.headerPattern !== 'none' && (
          <div
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              width: '58%',
              height: '100%',
              pointerEvents: 'none',
              zIndex: 0,
              opacity: (colors.headerPatternOpacity ?? 18) / 100,
              maskImage: 'linear-gradient(to left, rgba(0,0,0,1) 0%, rgba(0,0,0,0.45) 55%, rgba(0,0,0,0) 100%)',
              WebkitMaskImage: 'linear-gradient(to left, rgba(0,0,0,1) 0%, rgba(0,0,0,0.45) 55%, rgba(0,0,0,0) 100%)',
            }}
          >
            <svg width="100%" height="100%" viewBox="0 0 200 48" preserveAspectRatio="xMaxYMid slice" fill="none">
              {colors.headerPattern === 'geometric' && (
                <g stroke={HEADER_TEXT} strokeWidth="0.9">
                  <polygon points="160,0 200,0 200,40" fill={HEADER_TEXT} fillOpacity="0.18" />
                  <polygon points="120,48 175,0 200,48" />
                  <polygon points="145,48 200,12 200,48" fill={HEADER_TEXT} fillOpacity="0.12" />
                  <line x1="95" y1="0" x2="145" y2="48" />
                  <line x1="115" y1="0" x2="165" y2="48" />
                </g>
              )}
              {colors.headerPattern === 'waves' && (
                <g stroke={HEADER_TEXT} strokeWidth="1">
                  <path d="M40,40 Q90,10 140,35 T210,15" />
                  <path d="M55,48 Q105,18 155,42 T215,24" />
                  <path d="M75,48 Q125,26 175,46 T220,34" />
                  <path d="M30,28 Q85,2 135,24 T205,6" opacity="0.6" />
                </g>
              )}
              {colors.headerPattern === 'dots' && (
                <g fill={HEADER_TEXT}>
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((col) =>
                    [0, 1, 2, 3].map((row) => (
                      <circle
                        key={`${col}-${row}`}
                        cx={105 + col * 13 + (row % 2) * 6}
                        cy={7 + row * 11}
                        r={1.6 + col * 0.15}
                      />
                    ))
                  )}
                </g>
              )}
              {colors.headerPattern === 'rays' && (
                <g stroke={HEADER_TEXT} strokeWidth="1">
                  <line x1="200" y1="0" x2="80" y2="48" />
                  <line x1="200" y1="0" x2="110" y2="48" />
                  <line x1="200" y1="0" x2="138" y2="48" />
                  <line x1="200" y1="0" x2="162" y2="48" />
                  <line x1="200" y1="0" x2="184" y2="48" />
                  <line x1="200" y1="0" x2="60" y2="24" />
                </g>
              )}
              {colors.headerPattern === 'circles' && (
                <g stroke={HEADER_TEXT} strokeWidth="0.9">
                  <circle cx="192" cy="8" r="14" />
                  <circle cx="192" cy="8" r="24" />
                  <circle cx="192" cy="8" r="35" />
                  <circle cx="192" cy="8" r="47" opacity="0.7" />
                  <circle cx="192" cy="8" r="60" opacity="0.45" />
                </g>
              )}
            </svg>
          </div>
        )}
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 6, overflow: 'hidden', flex: 1 }}>
          {schoolInfo.logoUrl ? (
            <img
              src={schoolInfo.logoUrl}
              alt="Logo"
              crossOrigin="anonymous"
              style={{
                width: 32,
                height: 32,
                objectFit: 'contain',
                backgroundColor: '#ffffff',
                borderRadius: 6,
                padding: 1.5,
                border: '1px solid rgba(255,255,255,0.2)',
                flexShrink: 0,
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
              }}
            />
          ) : (
            <div style={{
              width: 32,
              height: 32,
              backgroundColor: 'rgba(255,255,255,0.15)',
              borderRadius: 6,
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <span style={{ fontSize: 12, color: HEADER_TEXT }}>🏫</span>
            </div>
          )}
          <div style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', gap: 1.5, minWidth: 0 }}>
            <div style={{
              fontSize: 8.5,
              fontWeight: '900',
              textTransform: 'uppercase',
              lineHeight: 1.1,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              color: HEADER_TEXT,
              letterSpacing: '0.01em',
            }}>
              {schoolInfo.name}
            </div>
            <div style={{ 
              fontSize: 6.5, 
              opacity: 0.85, 
              color: HEADER_TEXT,
              fontWeight: '700',
              letterSpacing: '0.06em',
              lineHeight: 1,
              whiteSpace: 'nowrap',
            }}>
              RÉPUBLIQUE TOGOLAISE
            </div>
          </div>
        </div>
        
        {/* Année Scolaire Badge */}
        <div style={{ 
          textAlign: 'right',
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 2,
        }}>
          <div style={{
            fontSize: 7,
            fontWeight: '900',
            color: HEADER_TEXT,
            backgroundColor: 'rgba(255,255,255,0.18)',
            border: '1px solid rgba(255,255,255,0.15)',
            borderRadius: 20,
            padding: '1.5px 6px',
            letterSpacing: '0.04em',
            lineHeight: 1,
            textTransform: 'uppercase',
          }}>
            Carte d'élève
          </div>
          <div style={{ 
            fontSize: 7.5, 
            fontWeight: '800', 
            color: HEADER_TEXT,
            whiteSpace: 'nowrap',
            opacity: 0.9,
            letterSpacing: '0.02em',
          }}>
            A.S. {student.schoolYear}
          </div>
        </div>
      </div>

      {/* Body Area */}
      <div style={{
        position: 'relative',
        display: 'flex',
        gap: 10,
        padding: '9px 10px 11px',
        boxSizing: 'border-box',
        flex: 1,
      }}>

        {/* Background Guilloché & Watermark Patterns */}
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 0 }}>
          {/* Guilloche Template */}
          {bgTemplate === 'guilloche' && (
            <svg width="100%" height="100%" opacity={bgOpacity} stroke={HEADER_BG} fill="none">
              <path d="M 0,15 Q 30,5 60,15 T 120,15 T 180,15 T 240,15 T 300,15 T 360,15" strokeWidth="0.5" />
              <path d="M 0,35 Q 30,25 60,35 T 120,35 T 180,35 T 240,35 T 300,35 T 360,35" strokeWidth="0.5" />
              <path d="M 0,55 Q 30,45 60,55 T 120,55 T 180,55 T 240,55 T 300,55 T 360,55" strokeWidth="0.5" />
              <path d="M 0,75 Q 30,65 60,75 T 120,75 T 180,75 T 240,75 T 300,75 T 360,75" strokeWidth="0.5" />
              <path d="M 0,95 Q 30,85 60,95 T 120,95 T 180,95 T 240,95 T 300,95 T 360,95" strokeWidth="0.5" />
              <path d="M 0,115 Q 30,105 60,115 T 120,115 T 180,115 T 240,115 T 300,115 T 360,115" strokeWidth="0.5" />
              <path d="M 0,135 Q 30,125 60,135 T 120,135 T 180,135 T 240,135 T 300,135 T 360,135" strokeWidth="0.5" />
            </svg>
          )}

          {/* Flag Template */}
          {bgTemplate === 'flag' && (
            <div style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(135deg, rgba(0,106,78,0.3) 0%, rgba(255,198,30,0.3) 50%, rgba(210,16,52,0.3) 100%)',
              opacity: bgOpacity * 1.5,
              width: '100%',
              height: '100%'
            }} />
          )}

          {/* Geometric Template */}
          {bgTemplate === 'geometric' && (
            <svg width="100%" height="100%" opacity={bgOpacity * 1.2} fill="none">
              <circle cx="0" cy="0" r="100" stroke={HEADER_BG} strokeWidth="1" />
              <circle cx="0" cy="0" r="95" stroke={HEADER_BG} strokeWidth="0.5" strokeDasharray="1,2" />
              <circle cx="350" cy="142" r="80" stroke={HEADER_BG} strokeWidth="1" />
              <circle cx="350" cy="142" r="75" stroke={HEADER_BG} strokeWidth="0.5" strokeDasharray="1,2" />
            </svg>
          )}

          {/* Central Watermark (rendered if not minimal) */}
          {bgTemplate !== 'minimal' && (
            <svg viewBox="0 0 120 120" style={{
              position: 'absolute',
              top: '55%',
              left: '52%',
              transform: 'translate(-50%, -50%)',
              width: '94px',
              height: '94px',
              opacity: bgOpacity * 0.8,
              color: HEADER_BG,
            }}>
              <circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" strokeWidth="0.5" strokeDasharray="2,2" />
              <circle cx="60" cy="60" r="50" fill="none" stroke="currentColor" strokeWidth="1" />
              <circle cx="60" cy="60" r="46" fill="none" stroke="currentColor" strokeWidth="0.5" />
              <path d="M45,45 Q60,40 75,45 Q78,65 60,85 Q42,65 45,45 Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <polygon points="60,46 62,52 68,52 63,56 65,62 60,58 55,62 57,56 52,52 58,52" fill="currentColor" />
              <text x="60" y="74" textAnchor="middle" fontSize="12" fontWeight="900" fontFamily="monospace" fill="currentColor">RT</text>
              <path d="M36,50 Q28,68 44,84" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="1,1.5" />
              <path d="M84,50 Q92,68 76,84" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="1,1.5" />
              <line x1="15" y1="60" x2="25" y2="60" stroke="currentColor" strokeWidth="0.5" />
              <line x1="95" y1="60" x2="105" y2="60" stroke="currentColor" strokeWidth="0.5" />
            </svg>
          )}
        </div>

        {/* Left Column: Photo + Matricule */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: 68,
          flexShrink: 0,
          zIndex: 1,
        }}>
          {/* Photo frame with double-bezel borders */}
          <div style={{
            width: 68,
            height: 80,
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 6,
            padding: 2,
            boxSizing: 'border-box',
            boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.02), 0 1px 2px rgba(0,0,0,0.03)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            overflow: 'hidden',
          }}>
            <div style={{
              width: '100%',
              height: '100%',
              borderRadius: 4,
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#f1f5f9',
            }}>
              {student.photoUrl ? (
                <img
                  src={student.photoUrl}
                  alt="Student"
                  crossOrigin="anonymous"
                  style={{ 
                    width: '100%', 
                    height: '100%', 
                    objectFit: 'cover',
                  }}
                />
              ) : (
                <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#cbd5e1" strokeWidth="1.5">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              )}
            </div>
          </div>

          {/* Monospace Matricule badge */}
          <div style={{
            fontSize: 6.5,
            fontWeight: '800',
            color: MATRICULE_COLOR,
            backgroundColor: `${MATRICULE_COLOR}12`,
            border: `1px solid ${MATRICULE_COLOR}25`,
            borderRadius: 4,
            padding: '3px 4px',
            letterSpacing: '0.05em',
            textAlign: 'center',
            lineHeight: 1,
            width: 68,
            boxSizing: 'border-box',
            marginTop: 5,
            fontFamily: "'Courier New', Courier, monospace",
            textTransform: 'uppercase',
            textOverflow: 'ellipsis',
            overflow: 'hidden',
            whiteSpace: 'nowrap',
          }}>
            {student.matricule}
          </div>

          {/* Official Togo Flag occupying full horizontal width under Matricule */}
          <div style={{
            width: 68,
            height: 32,
            marginTop: 'auto',
            borderRadius: 4,
            overflow: 'hidden',
            border: '1px solid rgba(0, 0, 0, 0.1)',
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)',
            boxSizing: 'border-box',
            flexShrink: 0,
          }}>
            <svg
              viewBox="0 0 68 32"
              width="100%"
              height="100%"
              preserveAspectRatio="none"
              style={{ display: 'block' }}
            >
              <rect x="0" y="0" width="68" height="6.4" fill="#006a4e" />
              <rect x="0" y="6.4" width="68" height="6.4" fill="#ffce00" />
              <rect x="0" y="12.8" width="68" height="6.4" fill="#006a4e" />
              <rect x="0" y="19.2" width="68" height="6.4" fill="#ffce00" />
              <rect x="0" y="25.6" width="68" height="6.4" fill="#006a4e" />
              <rect x="0" y="0" width="22" height="19.2" fill="#d21034" />
              <polygon
                points="11,3.4 12.6,8.2 17.6,8.2 13.6,11.1 15.1,15.8 11,12.9 6.9,15.8 8.4,11.1 4.4,8.2 9.4,8.2"
                fill="#ffffff"
              />
            </svg>
          </div>
        </div>

        {/* Middle Column: Details Grid */}
        <div style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          minWidth: 0,
          zIndex: 1,
        }}>
          <div>
            {/* Grid containing Left Column and Right Column */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1.1fr',
              gap: '4px 6px',
            }}>
              {/* Left Column: Nom, Prénoms, Sexe, Né(e) le */}
              <div>
                {/* Nom */}
                <div style={labelStyle}>Nom</div>
                <div style={{
                  fontSize: 11,
                  fontWeight: '900',
                  color: '#0f172a',
                  textTransform: 'uppercase',
                  lineHeight: 1.15,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}>
                  {student.lastName}
                </div>

                {/* Prénoms */}
                <div style={{ ...labelStyle, marginTop: 3.5 }}>Prénoms</div>
                <div style={{
                  fontSize: 10.5,
                  fontWeight: '800',
                  color: '#1e293b',
                  lineHeight: 1.15,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}>
                  {formatFirstName(student.firstName)}
                </div>

                {/* Sexe */}
                <div style={{ ...labelStyle, marginTop: 3.5 }}>Sexe</div>
                <div style={{
                  ...valueStyle,
                  fontSize: 9,
                }}>
                  {student.gender ? (student.gender.toUpperCase().startsWith('F') ? 'Féminin' : 'Masculin') : 'Masculin'}
                </div>

                {/* Né(e) le */}
                <div style={{ ...labelStyle, marginTop: 3.5 }}>Né(e) le</div>
                <div style={{ ...valueStyle, fontSize: 9 }}>{formatDate(student.birthDate)}</div>
              </div>

              {/* Right Column: Lieu, Classe, Centre d'examen */}
              <div>
                {/* À (Lieu) */}
                <div style={labelStyle}>À (Lieu)</div>
                <div style={{
                  ...valueStyle,
                  fontSize: 9,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }} title={student.birthPlace || '----'}>
                  {student.birthPlace || '----'}
                </div>

                {/* Classe */}
                <div style={{ ...labelStyle, marginTop: 4 }}>Classe</div>
                <div style={{ ...valueStyle, fontSize: 9 }}>{student.className}</div>

                {/* Centre d'examen */}
                <div style={{ ...labelStyle, marginTop: 4 }}>Centre d'examen</div>
                <div style={{
                  ...valueStyle,
                  fontSize: 8.5,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }} title={student.examCenter || '----'}>
                  {student.examCenter || '----'}
                </div>
              </div>
            </div>
          </div>

          {/* Secure Barcode area at bottom of details */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, height: 32, marginBottom: 0 }}>
            <div style={{ display: 'flex', flexDirection: 'column', width: 80, alignItems: 'center' }}>
              <div style={{ width: '100%', height: 13, overflow: 'hidden', display: 'flex', justifyContent: 'center' }}>
                <BarcodeGenerator value={student.matricule || '2025-TG-001'} width={0.8} height={13} />
              </div>
              <div style={{ fontSize: 4.5, color: '#94a3b8', fontFamily: 'monospace', letterSpacing: 0.5, textAlign: 'center', marginTop: 1, lineHeight: 1 }}>
                * {student.matricule || 'STUDENT'} *
              </div>
            </div>
            
            {/* Dynamic Security QR Code & Micro Hologram */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
              <QRGenerator value={student.matricule ? `MEPST-TG|${student.matricule}|${student.lastName}|${student.firstName}|${student.gender || 'M'}|${student.className}` : 'PREVIEW'} size={25} fgColor="#0f172a" />
              
              {/* Micro Hologram sticker next to it */}
              <div style={{
                width: 12,
                height: 12,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #ff0077 0%, #00ffcc 50%, #ffcc00 100%)',
                opacity: 0.65,
                border: '0.75px solid rgba(255,255,255,0.8)',
                boxShadow: '0 0.5px 1.5px rgba(0,0,0,0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
              }}>
                <div style={{ fontSize: 4.5, fontWeight: '900', color: '#ffffff', transform: 'rotate(-15deg)', fontFamily: 'sans-serif', textShadow: '0 0.5px 0.5px rgba(0,0,0,0.2)' }}>RT</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Expiration, Stamp & Signature */}
        <div style={{
          width: 78,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderLeft: '1px dashed #e2e8f0',
          paddingLeft: 6,
          boxSizing: 'border-box',
          zIndex: 1,
        }}>
          {/* Expiration date as a green security badge */}
          <div style={{ width: '100%', textAlign: 'center' }}>
            <div style={{ ...labelStyle, textAlign: 'center' }}>Expire le</div>
            <div style={{
              fontSize: 7.5,
              fontWeight: '800',
              color: '#047857',
              backgroundColor: '#ecfdf5',
              border: '1px solid #a7f3d0',
              borderRadius: 12,
              padding: '2px 4px',
              textAlign: 'center',
              width: '100%',
              boxSizing: 'border-box',
              marginTop: 1,
              lineHeight: 1,
            }}>
              {student.expirationDate ? formatDate(student.expirationDate) : '----'}
            </div>
          </div>

          {/* Cachet stamp location */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
            <div style={{ fontSize: 5, fontStyle: 'italic', color: '#94a3b8', fontWeight: '800', marginBottom: 1, lineHeight: 1 }}>CACHET</div>
            <div style={{
              width: 46,
              height: 46,
              borderRadius: '50%',
              backgroundColor: 'transparent',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'visible',
              position: 'relative',
              margin: '-2px 0',
            }}>
              {schoolInfo.stampUrl ? (
                <img
                  src={schoolInfo.stampUrl}
                  alt="Cachet"
                  crossOrigin="anonymous"
                  style={{
                    width: '125%',
                    height: '125%',
                    objectFit: 'contain',
                    opacity: 1,
                  }}
                />
              ) : (
                <div style={{
                  fontSize: 7,
                  color: '#cbd5e1',
                  textAlign: 'center',
                  lineHeight: 1,
                  fontFamily: 'monospace',
                }}>
                  SEAL
                </div>
              )}
            </div>
          </div>

          {/* Signature Proviseur */}
          <div style={{ width: '100%', textAlign: 'center' }}>
            <div style={{ fontSize: 5, fontStyle: 'italic', color: '#94a3b8', fontWeight: '800', lineHeight: 1 }}>{(schoolInfo.directorTitle || 'LE PROVISEUR').toUpperCase()}</div>
            <div style={{
              height: 18,
              width: '100%',
              borderBottom: '1px solid #f1f5f9',
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginTop: 1,
            }}>
              {schoolInfo.signatureUrl && (
                <img
                  src={schoolInfo.signatureUrl}
                  alt="Signature"
                  crossOrigin="anonymous"
                  style={{
                    position: 'absolute',
                    maxHeight: '100%',
                    maxWidth: '100%',
                    objectFit: 'contain',
                    opacity: 0.95,
                  }}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Footer bar */}
      <div style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 4,
        backgroundColor: FOOTER_BAR,
        zIndex: 2,
      }} />
    </div>
  );
}, (prevProps, nextProps) => {
  // Comparaison personnalisée pour éviter les re-renders inutiles
  return (
    prevProps.student.id === nextProps.student.id &&
    prevProps.student.firstName === nextProps.student.firstName &&
    prevProps.student.lastName === nextProps.student.lastName &&
    prevProps.student.gender === nextProps.student.gender &&
    prevProps.student.matricule === nextProps.student.matricule &&
    prevProps.student.className === nextProps.student.className &&
    prevProps.student.schoolYear === nextProps.student.schoolYear &&
    prevProps.student.birthDate === nextProps.student.birthDate &&
    prevProps.student.birthPlace === nextProps.student.birthPlace &&
    prevProps.student.examCenter === nextProps.student.examCenter &&
    prevProps.student.photoUrl === nextProps.student.photoUrl &&
    prevProps.student.expirationDate === nextProps.student.expirationDate &&
    prevProps.schoolInfo.name === nextProps.schoolInfo.name &&
    prevProps.schoolInfo.logoUrl === nextProps.schoolInfo.logoUrl &&
    prevProps.schoolInfo.signatureUrl === nextProps.schoolInfo.signatureUrl &&
    prevProps.schoolInfo.stampUrl === nextProps.schoolInfo.stampUrl &&
    prevProps.schoolInfo.directorTitle === nextProps.schoolInfo.directorTitle &&
    JSON.stringify(prevProps.schoolInfo.cardColors) === JSON.stringify(nextProps.schoolInfo.cardColors) &&
    prevProps.showCuttingMarks === nextProps.showCuttingMarks
  );
});
