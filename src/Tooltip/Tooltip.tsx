import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Emoji from '../Emoji/Emoji';
import './Tooltip.scss';

interface TooltipProps {
  content: string;
  emoji?: string;
  children?: React.ReactNode;
  compact?: boolean;
  interactive?: boolean;
  quoted?: boolean;
}

const VIEWPORT_PADDING = 10;
const ARROW_GAP = 10;
const NAVBAR_SAFE_TOP = 58;
const ARROW_EDGE_INSET = 14;

const QuestionMarkIcon: React.FC = () => (
  <svg
    fill="white"
    width="16px"
    height="16px"
    viewBox="0 0 395.001 395"
    aria-hidden="true"
  >
    <g>
      <path d="M322.852,0H72.15C32.366,0,0,32.367,0,72.15v250.7C0,362.634,32.367,395,72.15,395h250.701 c39.784,0,72.15-32.366,72.15-72.15V72.15C395.002,32.367,362.635,0,322.852,0z M370.002,322.85 c0,25.999-21.151,47.15-47.15,47.15H72.15C46.151,370,25,348.849,25,322.85V72.15C25,46.151,46.151,25,72.15,25h250.701 c25.999,0,47.15,21.151,47.15,47.15L370.002,322.85L370.002,322.85z" />
      <path d="M197.501,79.908c-33.775,0-61.253,27.479-61.253,61.254c0,6.903,5.596,12.5,12.5,12.5c6.904,0,12.5-5.597,12.5-12.5 c0-19.99,16.263-36.254,36.253-36.254s36.253,16.264,36.253,36.254c0,11.497-8.314,19.183-22.01,30.474 c-12.536,10.334-26.743,22.048-26.743,40.67v40.104c0,6.902,5.597,12.5,12.5,12.5c6.903,0,12.5-5.598,12.5-12.5v-40.104 c0-6.832,8.179-13.574,17.646-21.381c13.859-11.426,31.106-25.646,31.106-49.763C258.754,107.386,231.275,79.908,197.501,79.908z" />
      <path d="M197.501,283.024c-8.842,0-16.034,7.193-16.034,16.035c0,8.84,7.192,16.033,16.034,16.033 c8.841,0,16.034-7.193,16.034-16.033C213.535,290.217,206.342,283.024,197.501,283.024z" />
    </g>
  </svg>
);

const Tooltip: React.FC<TooltipProps> = ({
  content,
  emoji,
  children,
  compact = false,
  interactive = false,
  quoted = false,
}) => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLSpanElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const lastPointerTypeRef = useRef<string>('mouse');

  const updatePosition = useCallback(() => {
    const triggerEl = triggerRef.current;
    const tooltipEl = tooltipRef.current;
    if (!triggerEl || !tooltipEl) return;

    const triggerRect = triggerEl.getBoundingClientRect();
    if (triggerRect.bottom < 0 || triggerRect.top > window.innerHeight) {
      setOpen(false);
      return;
    }

    const tipRect = tooltipEl.getBoundingClientRect();
    const triggerCenterX = triggerRect.left + triggerRect.width / 2;
    const maxLeft = Math.max(
      VIEWPORT_PADDING,
      window.innerWidth - tipRect.width - VIEWPORT_PADDING,
    );
    const left = Math.min(
      Math.max(triggerCenterX - tipRect.width / 2, VIEWPORT_PADDING),
      maxLeft,
    );
    const maxArrowLeft = Math.max(ARROW_EDGE_INSET, tipRect.width - ARROW_EDGE_INSET);
    const arrowLeft = Math.min(
      Math.max(triggerCenterX - left, ARROW_EDGE_INSET),
      maxArrowLeft,
    );

    const spaceBelow = window.innerHeight - triggerRect.bottom;
    const spaceAbove = triggerRect.top - NAVBAR_SAFE_TOP;
    const neededHeight = tipRect.height + ARROW_GAP + VIEWPORT_PADDING;
    const placeAbove = spaceBelow < neededHeight && spaceAbove > spaceBelow;

    const top = placeAbove
      ? Math.max(VIEWPORT_PADDING, triggerRect.top - tipRect.height - ARROW_GAP)
      : Math.min(
          Math.max(VIEWPORT_PADDING, window.innerHeight - tipRect.height - VIEWPORT_PADDING),
          triggerRect.bottom + ARROW_GAP,
        );

    tooltipEl.dataset.placement = placeAbove ? 'top' : 'bottom';
    tooltipEl.style.setProperty('--tooltip-arrow-left', `${arrowLeft}px`);
    tooltipEl.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
    tooltipEl.style.visibility = 'visible';
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, content, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (triggerRef.current && !triggerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    window.addEventListener('scroll', updatePosition, { capture: true, passive: true });
    window.addEventListener('resize', updatePosition, { passive: true });
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('scroll', updatePosition, { capture: true });
      window.removeEventListener('resize', updatePosition);
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, updatePosition]);

  return (
    <span
      ref={triggerRef}
      className={`tooltip${children ? ' tooltip--custom' : ''}${interactive ? ' tooltip--interactive' : ''}`}
      tabIndex={interactive ? undefined : 0}
      onPointerDown={(event) => {
        lastPointerTypeRef.current = event.pointerType;
      }}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') {
          setOpen(true);
        }
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') {
          setOpen(false);
        }
      }}
      onClick={(event) => {
        if (interactive) {
          setOpen(false);
          return;
        }
        if (lastPointerTypeRef.current !== 'mouse') {
          event.stopPropagation();
          setOpen((prev) => !prev);
        }
      }}
      onFocus={(event) => {
        const target = event.target as HTMLElement | null;
        if (target?.matches?.(':focus-visible')) {
          setOpen(true);
        }
      }}
      onBlur={() => setOpen(false)}
    >
      {children ? (
        children
      ) : !emoji ? (
        <QuestionMarkIcon />
      ) : (
        <Emoji emoji={emoji} ariaLabel="tooltip icon" classes="tooltip-icon" />
      )}
      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={tooltipRef}
            className={`tooltip-content${compact ? ' tooltip-content--compact' : ''}${quoted ? ' tooltip-content--quoted' : ''}`}
            role="tooltip"
            aria-label="tooltip content"
            data-placement="bottom"
          >
            <div className="tooltip-arrow" aria-hidden="true" />
            {quoted ? (
              <>
                <span className="tooltip-quote-mark tooltip-quote-mark--open" aria-hidden="true">
                  &ldquo;
                </span>
                {content}
                <span className="tooltip-quote-mark tooltip-quote-mark--close" aria-hidden="true">
                  &rdquo;
                </span>
              </>
            ) : (
              content
            )}
          </div>,
          document.body,
        )}
    </span>
  );
};

export default Tooltip;
