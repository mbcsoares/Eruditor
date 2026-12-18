import React from 'react';
import { motion } from 'motion/react';
import { getThemeColors } from '../utils/themeColors';

interface EruditorLogoProps {
  className?: string;
  size?: number;
  animate?: boolean;
  variant?: 'default' | 'minimal' | 'icon';
  glowColor?: string;
}

export const EruditorLogo: React.FC<EruditorLogoProps> = ({
  className = '',
  size = 48,
  animate = true,
  variant = 'default',
  glowColor,
}) => {
  const tc = getThemeColors();
  const accentColor = glowColor || tc.accentPrimary || '#ec4899';

  const center = 60;
  const outerRadius = 45;
  const innerRadius = 32;
  const coreRadius = 14;

  const nodeColors = {
    primary: tc.accentPrimary || '#ec4899',
    ciano: tc.accentCiano || '#06b6d4',
    magenta: tc.accentMagenta || '#ec4899',
    silver: tc.textTertiary || '#94a3b8',
    dourado: tc.accentDourado || '#f59e0b',
  };

  const renderTicks = (count: number, r1: number, r2: number, color: string, opacity: number) => {
    return [...Array(count)].map((_, i) => {
      const angle = (i * (360 / count) * Math.PI) / 180;
      return (
        <motion.line
          key={`tick-${i}`}
          x1={center + r1 * Math.cos(angle)}
          y1={center + r1 * Math.sin(angle)}
          x2={center + r2 * Math.cos(angle)}
          y2={center + r2 * Math.sin(angle)}
          stroke={color}
          strokeWidth={1.2}
          opacity={opacity}
          animate={animate ? {
            opacity: [opacity, opacity * 0.5, opacity],
          } : undefined}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: i * 0.05,
          }}
        />
      );
    });
  };

  const outerNodes = [
    { cx: center, cy: center - outerRadius, color: nodeColors.primary, label: 'top' },
    { cx: center, cy: center + outerRadius, color: nodeColors.primary, label: 'bottom' },
    { cx: center - outerRadius, cy: center, color: nodeColors.ciano, label: 'left' },
    { cx: center + outerRadius, cy: center, color: nodeColors.ciano, label: 'right' },
  ];

  const diagonalNodes = [
    { cx: 28, cy: 28, color: nodeColors.magenta },
    { cx: 92, cy: 28, color: nodeColors.magenta },
    { cx: 28, cy: 92, color: nodeColors.magenta },
    { cx: 92, cy: 92, color: nodeColors.magenta },
  ];

  const intermediateNodes = [
    { cx: 49, cy: 37 }, { cx: 71, cy: 37 },
    { cx: 37, cy: 49 }, { cx: 83, cy: 49 },
    { cx: 49, cy: 83 }, { cx: 71, cy: 83 },
    { cx: 37, cy: 71 }, { cx: 83, cy: 71 },
  ];

  return (
    <>
      <style>{`
        @keyframes eruditor-logo-pulse {
          0%, 100% { transform: scale(1); opacity: 0.9; }
          50% { transform: scale(1.15); opacity: 1; }
        }

        @keyframes eruditor-logo-rotate-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes eruditor-logo-glow-pulse {
          0%, 100% {
            filter: drop-shadow(0 0 6px ${accentColor}44);
          }
          50% {
            filter: drop-shadow(0 0 12px ${accentColor}88);
          }
        }
      `}</style>

      <motion.svg
        className={`${className} select-none`}
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        whileHover={animate ? {
          scale: 1.08,
          rotate: 8,
          filter: `drop-shadow(0 0 16px ${accentColor}66)`,
        } : undefined}
        whileTap={animate ? {
          scale: 0.92,
          rotate: -4,
        } : undefined}
        style={animate ? {
          animation: 'eruditor-logo-glow-pulse 3s ease-in-out infinite',
        } : undefined}
        role="img"
        aria-label="Logotipo Eruditor - Plataforma de conhecimento"
      >
        <defs>
          <radialGradient id="logoGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.2" />
            <stop offset="60%" stopColor={accentColor} stopOpacity="0.05" />
            <stop offset="100%" stopColor={tc.bgPrimary || '#0f172a'} stopOpacity="0" />
          </radialGradient>

          <radialGradient id="coreGradient" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={accentColor} stopOpacity="1" />
            <stop offset="70%" stopColor={accentColor} stopOpacity="0.8" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.3" />
          </radialGradient>

          <radialGradient id="nodeGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="white" stopOpacity="0.4" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </radialGradient>

          <filter id="nodeShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="0" stdDeviation="2" floodColor="#000" floodOpacity="0.3" />
          </filter>
        </defs>

        {variant !== 'minimal' && (
          <motion.circle
            cx={center}
            cy={center}
            r={55}
            fill="url(#logoGlow)"
            animate={animate ? {
              scale: [1, 1.08, 1],
              opacity: [0.8, 1, 0.8],
            } : undefined}
            transition={{
              duration: 4,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        )}

        {variant !== 'icon' && (
          <>
            <motion.circle
              cx={center}
              cy={center}
              r={outerRadius}
              stroke={tc.border || '#334155'}
              strokeWidth="1.2"
              strokeDasharray="3 4"
              fill="none"
              animate={animate ? {
                rotate: [0, 360],
              } : undefined}
              transition={{
                duration: 60,
                repeat: Infinity,
                ease: 'linear',
              }}
            />

            <circle
              cx={center}
              cy={center}
              r={innerRadius}
              stroke={tc.border || '#334155'}
              strokeWidth="1.5"
              fill="none"
              opacity="0.8"
            />

            <circle
              cx={center}
              cy={center}
              r={24}
              stroke={tc.divider || '#475569'}
              strokeWidth="0.5"
              fill="none"
              opacity="0.4"
            />
          </>
        )}

        {variant !== 'icon' && (
          <g stroke={tc.divider || '#475569'} strokeWidth="0.8" opacity="0.7">
            <line x1={center} y1={center - outerRadius} x2={center} y2={center + outerRadius} />
            <line x1={center - outerRadius} y1={center} x2={center + outerRadius} y2={center} />

            <line x1={center} y1={center - outerRadius} x2={37} y2={37} />
            <line x1={center} y1={center - outerRadius} x2={83} y2={37} />
            <line x1={center} y1={center + outerRadius} x2={37} y2={83} />
            <line x1={center} y1={center + outerRadius} x2={83} y2={83} />

            <line x1={center - outerRadius} y1={center} x2={37} y2={37} />
            <line x1={center - outerRadius} y1={center} x2={37} y2={83} />
            <line x1={center + outerRadius} y1={center} x2={83} y2={37} />
            <line x1={center + outerRadius} y1={center} x2={83} y2={83} />

            <line x1={37} y1={37} x2={83} y2={37} />
            <line x1={37} y1={83} x2={83} y2={83} />
            <line x1={37} y1={37} x2={37} y2={83} />
            <line x1={83} y1={37} x2={83} y2={83} />
          </g>
        )}

        {variant !== 'minimal' && renderTicks(24, 17, 21, nodeColors.primary, 0.85)}

        {variant !== 'minimal' && (
          <motion.circle
            cx={center}
            cy={center}
            r={coreRadius}
            stroke={accentColor}
            strokeWidth="1.8"
            strokeDasharray="4 2"
            fill="none"
            animate={animate ? {
              strokeDashoffset: [0, -20],
            } : undefined}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: 'linear',
            }}
          />
        )}

        <motion.circle
          cx={center}
          cy={center}
          r={variant === 'icon' ? 9 : 7.5}
          fill="url(#coreGradient)"
          filter="url(#nodeShadow)"
          animate={animate ? {
            scale: [1, 1.2, 1],
            opacity: [0.9, 1, 0.9],
          } : undefined}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />

        {variant !== 'minimal' && (
          <motion.circle
            cx={center}
            cy={center}
            r={2.5}
            fill="white"
            animate={animate ? {
              opacity: [0.6, 1, 0.6],
            } : undefined}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        )}

        {variant !== 'icon' && outerNodes.map((node, index) => (
          <g key={`outer-${node.label}`}>
            <circle
              cx={node.cx}
              cy={node.cy}
              r={8}
              fill={`${node.color}22`}
            />
            <motion.circle
              cx={node.cx}
              cy={node.cy}
              r={4.5}
              fill={node.color}
              stroke={tc.bgPrimary || '#0f172a'}
              strokeWidth="1.5"
              filter="url(#nodeShadow)"
              animate={animate ? {
                scale: [1, 1.15, 1],
              } : undefined}
              transition={{
                duration: 2.5,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: index * 0.3,
              }}
            />
            <circle
              cx={node.cx}
              cy={node.cy}
              r={1.5}
              fill="white"
              opacity="0.6"
            />
          </g>
        ))}

        {variant !== 'icon' && diagonalNodes.map((node, index) => (
          <g key={`diag-${index}`}>
            <circle
              cx={node.cx}
              cy={node.cy}
              r={7}
              fill={`${node.color}22`}
            />
            <motion.circle
              cx={node.cx}
              cy={node.cy}
              r={4.5}
              fill={node.color}
              stroke={tc.bgPrimary || '#0f172a'}
              strokeWidth="1.5"
              filter="url(#nodeShadow)"
              animate={animate ? {
                scale: [1, 1.1, 1],
              } : undefined}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: index * 0.25,
              }}
            />
            <circle
              cx={node.cx}
              cy={node.cy}
              r={1.5}
              fill="white"
              opacity="0.6"
            />
          </g>
        ))}

        {variant !== 'icon' && intermediateNodes.map((node, index) => (
          <motion.circle
            key={`inter-${index}`}
            cx={node.cx}
            cy={node.cy}
            r={3.5}
            fill={nodeColors.silver}
            filter="url(#nodeShadow)"
            animate={animate ? {
              opacity: [0.7, 1, 0.7],
            } : undefined}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: index * 0.15,
            }}
          />
        ))}

        {variant === 'icon' && (
          <>
            <motion.circle
              cx={center}
              cy={center - 28}
              r={5}
              fill={nodeColors.dourado}
              stroke={tc.bgPrimary || '#0f172a'}
              strokeWidth="1.5"
              filter="url(#nodeShadow)"
              animate={animate ? {
                scale: [1, 1.2, 1],
              } : undefined}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
            <circle
              cx={center}
              cy={center - 28}
              r={2}
              fill="white"
              opacity="0.6"
            />
          </>
        )}
      </motion.svg>
    </>
  );
};
