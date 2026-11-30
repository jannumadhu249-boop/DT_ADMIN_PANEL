import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

/* ─────────────────────────────────────────────────────────────
   StatusDropdown — replacement for long native <select> lists
   (e.g. the 27-entry File Status picker).

   A native select popup is painted by the browser, so CSS cannot
   cap it: with a long option list it runs past the bottom of the
   viewport and the page underneath cannot be read. This component
   renders its own listbox in a portal with:
   - a fixed max height (~7 rows) and internal scrolling,
   - a width that starts at the trigger width and grows to the
     longest option (capped to the viewport),
   - flip-up placement when there is not enough room below,
   - keyboard support (arrows / Home / End / Enter / Escape).

   Props:
   - value          : currently selected option (string)
   - options        : array of option strings
   - onChange(next) : called with the newly picked option
   - className/style: trigger styling (usually the form input box)
   - placeholder    : shown when value is empty
   - disabled       : disables the trigger
   - ariaLabel      : accessible name for the trigger and listbox
───────────────────────────────────────────────────────────── */

const MAX_PANEL_HEIGHT = 270;
const MIN_PANEL_HEIGHT = 120;
const TRIGGER_GAP = 4;
const VIEWPORT_MARGIN = 12;

export default function StatusDropdown({
  value,
  options = [],
  onChange,
  placeholder = 'Select',
  className = '',
  style,
  disabled = false,
  ariaLabel,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [panelStyle, setPanelStyle] = useState(null);
  const [activeIndex, setActiveIndex] = useState(-1);

  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  // Index highlighted when the panel opens (read once, not a dependency)
  const openIndexRef = useRef(0);

  const selectedIndex = options.indexOf(value);

  /* Place the panel against the trigger, flipping up when the space
     below is too small and there is more room above. */
  const measure = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    const spaceBelow = viewportHeight - rect.bottom - TRIGGER_GAP - VIEWPORT_MARGIN;
    const spaceAbove = rect.top - TRIGGER_GAP - VIEWPORT_MARGIN;
    const openAbove = spaceBelow < MIN_PANEL_HEIGHT && spaceAbove > spaceBelow;
    const available = openAbove ? spaceAbove : spaceBelow;

    const left = Math.min(
      Math.max(rect.left, VIEWPORT_MARGIN),
      Math.max(viewportWidth - rect.width - VIEWPORT_MARGIN, VIEWPORT_MARGIN)
    );

    const next = {
      position: 'fixed',
      left: `${left}px`,
      minWidth: `${rect.width}px`,
      maxWidth: `${Math.max(rect.width, viewportWidth - left - VIEWPORT_MARGIN)}px`,
      maxHeight: `${Math.min(MAX_PANEL_HEIGHT, Math.max(available, MIN_PANEL_HEIGHT))}px`,
    };

    // Anchor to the edge nearest the trigger so short lists hug it
    if (openAbove) next.bottom = `${viewportHeight - rect.top + TRIGGER_GAP}px`;
    else next.top = `${rect.bottom + TRIGGER_GAP}px`;

    setPanelStyle(next);
  }, []);

  const scrollOptionIntoView = useCallback(index => {
    const panel = panelRef.current;
    if (!panel) return;
    const option = panel.children[index];
    if (!option) return;
    const panelRect = panel.getBoundingClientRect();
    const optionRect = option.getBoundingClientRect();
    if (optionRect.top < panelRect.top) panel.scrollTop -= panelRect.top - optionRect.top + 4;
    else if (optionRect.bottom > panelRect.bottom) panel.scrollTop += optionRect.bottom - panelRect.bottom + 4;
  }, []);

  const closePanel = useCallback(returnFocus => {
    setIsOpen(false);
    setPanelStyle(null);
    if (returnFocus) triggerRef.current?.focus({ preventScroll: true });
  }, []);

  const openPanel = () => {
    if (disabled) return;
    const initialIndex = selectedIndex >= 0 ? selectedIndex : 0;
    measure();
    openIndexRef.current = initialIndex;
    setActiveIndex(initialIndex);
    setIsOpen(true);
  };

  const pickOption = index => {
    const nextValue = options[index];
    if (nextValue !== undefined && nextValue !== value) onChange?.(nextValue);
    closePanel(true);
  };

  /* Reposition while the page (or a scroll container) moves under
     the panel, and keep the panel sized to the current viewport. */
  useLayoutEffect(() => {
    if (!isOpen) return;

    const onScroll = event => {
      const panel = panelRef.current;
      if (panel && event.target instanceof Node && panel.contains(event.target)) return;
      measure();
    };
    const onResize = () => measure();

    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    panelRef.current?.focus({ preventScroll: true });
    // Bring the current value into view without scrolling the page itself
    scrollOptionIntoView(openIndexRef.current);

    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
    };
  }, [isOpen, measure, scrollOptionIntoView]);

  /* Close on an outside pointer press (clicking the trigger is left to
     the trigger's own handler so it can toggle). */
  useEffect(() => {
    if (!isOpen) return;

    const onPointerDown = event => {
      const target = event.target;
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      closePanel();
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [isOpen, closePanel]);

  const handlePanelKeyDown = event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closePanel(true);
      return;
    }
    if (event.key === 'Tab') {
      closePanel();
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!options.length) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const start = activeIndex < 0 ? (step > 0 ? -1 : options.length) : activeIndex;
      const next = Math.min(Math.max(start + step, 0), options.length - 1);
      setActiveIndex(next);
      scrollOptionIntoView(next);
      return;
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      if (!options.length) return;
      const next = event.key === 'Home' ? 0 : options.length - 1;
      setActiveIndex(next);
      scrollOptionIntoView(next);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (activeIndex >= 0) pickOption(activeIndex);
    }
  };

  const handleTriggerKeyDown = event => {
    if (disabled) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) openPanel();
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={className}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          width: '100%',
          background: '#fff',
          fontFamily: 'inherit',
          textAlign: 'left',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.6 : 1,
          ...style,
        }}
        onClick={() => (isOpen ? closePanel() : openPanel())}
        onKeyDown={handleTriggerKeyDown}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>
          {value || placeholder}
        </span>
        <ChevronDown
          size={16}
          style={{
            flexShrink: 0,
            color: '#64748b',
            transition: 'transform 0.15s ease',
            transform: isOpen ? 'rotate(180deg)' : 'none',
          }}
        />
      </button>

      {isOpen && panelStyle &&
        createPortal(
          <div
            ref={panelRef}
            role="listbox"
            tabIndex={-1}
            aria-label={ariaLabel}
            onKeyDown={handlePanelKeyDown}
            style={{
              ...panelStyle,
              background: '#fff',
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              boxShadow: '0 12px 28px rgba(15, 23, 42, 0.18)',
              overflowY: 'auto',
              overflowX: 'hidden',
              overscrollBehavior: 'contain',
              padding: '4px',
              outline: 'none',
              zIndex: 4000,
            }}
          >
            {options.map((option, index) => {
              const isSelected = option === value;
              const isActive = index === activeIndex;
              return (
                <button
                  key={option}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => pickOption(index)}
                  onMouseEnter={() => setActiveIndex(index)}
                  title={option}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    width: '100%',
                    minHeight: '30px',
                    padding: '6px 10px',
                    border: 'none',
                    borderRadius: '4px',
                    background: isActive ? '#e6f3f9' : 'transparent',
                    color: isSelected ? '#0076a3' : '#0f172a',
                    fontWeight: isSelected ? '600' : '400',
                    fontSize: '13px',
                    fontFamily: 'inherit',
                    textAlign: 'left',
                    whiteSpace: 'nowrap',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>{option}</span>
                  {isSelected && <Check size={14} style={{ flexShrink: 0 }} />}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
}
