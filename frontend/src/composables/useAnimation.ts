// ============================================
// SCADA WECON - GSAP Animation Composable
// Industrial Animation Effects for SCADA
// ============================================

import { ref, onMounted, onUnmounted, type Ref } from 'vue';
import gsap from 'gsap';

// ====== Alarm Pulse Animation ======
export function useAlarmPulse(elementRef: Ref<HTMLElement | null>, options?: {
  duration?: number;
  scale?: number;
  intensity?: 'low' | 'medium' | 'high';
}) {
  const isAnimating = ref(false);
  let timeline: gsap.core.Timeline | null = null;

  const intensity = options?.intensity || 'medium';
  const duration = options?.duration || (intensity === 'high' ? 0.5 : intensity === 'medium' ? 0.8 : 1.2);
  const scale = options?.scale || (intensity === 'high' ? 1.1 : intensity === 'medium' ? 1.05 : 1.02);

  function start(): void {
    if (!elementRef.value || isAnimating.value) return;
    
    isAnimating.value = true;
    timeline = gsap.timeline({ repeat: -1 });
    
    timeline
      .to(elementRef.value, {
        scale,
        opacity: 0.7,
        boxShadow: `0 0 20px rgba(245, 108, 108, 0.6)`,
        duration: duration / 2,
        ease: 'power2.inOut',
      })
      .to(elementRef.value, {
        scale: 1,
        opacity: 1,
        boxShadow: `0 0 0px rgba(245, 108, 108, 0)`,
        duration: duration / 2,
        ease: 'power2.inOut',
      });
  }

  function stop(): void {
    if (timeline) {
      timeline.kill();
      timeline = null;
    }
    isAnimating.value = false;
    
    if (elementRef.value) {
      gsap.set(elementRef.value, {
        scale: 1,
        opacity: 1,
        boxShadow: 'none',
      });
    }
  }

  onUnmounted(() => {
    stop();
  });

  return { start, stop, isAnimating };
}

// ====== Blinking Animation ======
export function useBlinkAnimation(elementRef: Ref<HTMLElement | null>, options?: {
  duration?: number;
  minOpacity?: number;
}) {
  const isAnimating = ref(false);
  let tween: gsap.core.Tween | null = null;

  const duration = options?.duration || 0.5;
  const minOpacity = options?.minOpacity || 0.3;

  function start(): void {
    if (!elementRef.value || isAnimating.value) return;
    
    isAnimating.value = true;
    tween = gsap.to(elementRef.value, {
      opacity: minOpacity,
      duration,
      repeat: -1,
      yoyo: true,
      ease: 'power1.inOut',
    });
  }

  function stop(): void {
    if (tween) {
      tween.kill();
      tween = null;
    }
    isAnimating.value = false;
    
    if (elementRef.value) {
      gsap.set(elementRef.value, { opacity: 1 });
    }
  }

  onUnmounted(() => {
    stop();
  });

  return { start, stop, isAnimating };
}

// ====== Counter Animation ======
export function useCounterAnimation(options?: {
  duration?: number;
  ease?: string;
}) {
  const duration = options?.duration || 1;
  const ease = options?.ease || 'power2.out';

  function animateTo(
    elementRef: Ref<HTMLElement | null>,
    endValue: number,
    startValue = 0,
    prefix = '',
    suffix = ''
  ): void {
    if (!elementRef.value) return;

    const obj = { value: startValue };
    
    gsap.to(obj, {
      value: endValue,
      duration,
      ease,
      onUpdate: () => {
        if (elementRef.value) {
          elementRef.value.textContent = `${prefix}${Math.round(obj.value)}${suffix}`;
        }
      },
    });
  }

  return { animateTo };
}

// ====== Fade In Animation ======
export function useFadeIn(elementRef: Ref<HTMLElement | null>, options?: {
  duration?: number;
  delay?: number;
  y?: number;
}) {
  const duration = options?.duration || 0.5;
  const delay = options?.delay || 0;
  const y = options?.y || 20;

  function animate(): void {
    if (!elementRef.value) return;
    
    gsap.fromTo(elementRef.value, 
      { opacity: 0, y },
      { opacity: 1, y: 0, duration, delay, ease: 'power2.out' }
    );
  }

  onMounted(() => {
    animate();
  });

  return { animate };
}

// ====== Stagger List Animation ======
export function useStaggerAnimation(options?: {
  duration?: number;
  stagger?: number;
  y?: number;
}) {
  const duration = options?.duration || 0.4;
  const stagger = options?.stagger || 0.1;
  const y = options?.y || 20;

  function animateList(selector: string, container?: HTMLElement): void {
    const elements = container 
      ? container.querySelectorAll(selector)
      : document.querySelectorAll(selector);
    
    if (elements.length === 0) return;

    gsap.fromTo(elements,
      { opacity: 0, y },
      { 
        opacity: 1, 
        y: 0, 
        duration, 
        stagger, 
        ease: 'power2.out' 
      }
    );
  }

  return { animateList };
}

// ====== Industrial Equipment Animation ======
export function useEquipmentAnimation() {
  // Rotating animation (for motors, fans, pumps)
  function startRotation(
    elementRef: Ref<HTMLElement | SVGElement | null>,
    options?: { duration?: number; direction?: 'cw' | 'ccw' }
  ): gsap.core.Tween | null {
    if (!elementRef.value) return null;

    const duration = options?.duration || 2;
    const rotation = options?.direction === 'ccw' ? -360 : 360;

    return gsap.to(elementRef.value, {
      rotation,
      duration,
      repeat: -1,
      ease: 'none',
      transformOrigin: 'center center',
    });
  }

  // Piston/reciprocating animation (for pumps, cylinders)
  function startReciprocating(
    elementRef: Ref<HTMLElement | SVGElement | null>,
    options?: { duration?: number; distance?: number; axis?: 'x' | 'y' }
  ): gsap.core.Timeline | null {
    if (!elementRef.value) return null;

    const duration = options?.duration || 1;
    const distance = options?.distance || 20;
    const axis = options?.axis || 'y';

    const timeline = gsap.timeline({ repeat: -1 });
    
    timeline
      .to(elementRef.value, {
        [axis]: distance,
        duration: duration / 2,
        ease: 'power1.inOut',
      })
      .to(elementRef.value, {
        [axis]: 0,
        duration: duration / 2,
        ease: 'power1.inOut',
      });

    return timeline;
  }

  // Flow animation (for pipes, conveyors)
  function startFlowAnimation(
    elementRef: Ref<HTMLElement | SVGElement | null>,
    options?: { duration?: number; distance?: number }
  ): gsap.core.Tween | null {
    if (!elementRef.value) return null;

    const duration = options?.duration || 1;
    const distance = options?.distance || 100;

    return gsap.to(elementRef.value, {
      backgroundPositionX: `${distance}%`,
      duration,
      repeat: -1,
      ease: 'none',
    });
  }

  // Valve animation (open/close)
  function animateValve(
    elementRef: Ref<HTMLElement | SVGElement | null>,
    isOpen: boolean,
    duration = 0.5
  ): gsap.core.Tween | null {
    if (!elementRef.value) return null;

    return gsap.to(elementRef.value, {
      rotation: isOpen ? 0 : 90,
      duration,
      ease: 'power2.inOut',
      transformOrigin: 'center center',
    });
  }

  // Level animation (for tanks)
  function animateLevel(
    elementRef: Ref<HTMLElement | SVGElement | null>,
    level: number, // 0-100
    duration = 1
  ): gsap.core.Tween | null {
    if (!elementRef.value) return null;

    const clampedLevel = Math.max(0, Math.min(100, level));

    return gsap.to(elementRef.value, {
      height: `${clampedLevel}%`,
      duration,
      ease: 'power2.out',
    });
  }

  return {
    startRotation,
    startReciprocating,
    startFlowAnimation,
    animateValve,
    animateLevel,
  };
}

// ====== Chart Animation ======
export function useChartAnimation() {
  function animateChartEntry(chartContainer: HTMLElement | null): void {
    if (!chartContainer) return;

    gsap.fromTo(chartContainer,
      { opacity: 0, scale: 0.95 },
      { opacity: 1, scale: 1, duration: 0.6, ease: 'power2.out' }
    );
  }

  function animateDataUpdate(element: HTMLElement | null): void {
    if (!element) return;

    gsap.fromTo(element,
      { backgroundColor: 'rgba(16, 197, 189, 0.2)' },
      { backgroundColor: 'transparent', duration: 0.5, ease: 'power1.out' }
    );
  }

  return { animateChartEntry, animateDataUpdate };
}

// ====== Status Indicator Animation ======
export function useStatusIndicator(elementRef: Ref<HTMLElement | null>) {
  let currentTween: gsap.core.Tween | null = null;

  function setOnline(): void {
    stopAnimation();
    if (!elementRef.value) return;
    
    gsap.set(elementRef.value, {
      backgroundColor: '#67C23A',
      boxShadow: '0 0 8px rgba(103, 194, 58, 0.5)',
    });
  }

  function setOffline(): void {
    stopAnimation();
    if (!elementRef.value) return;
    
    gsap.set(elementRef.value, {
      backgroundColor: '#909399',
      boxShadow: 'none',
    });
  }

  function setAlarm(): void {
    if (!elementRef.value) return;
    
    stopAnimation();
    currentTween = gsap.to(elementRef.value, {
      backgroundColor: '#F56C6C',
      boxShadow: '0 0 12px rgba(245, 108, 108, 0.8)',
      duration: 0.5,
      repeat: -1,
      yoyo: true,
      ease: 'power1.inOut',
    });
  }

  function setWarning(): void {
    if (!elementRef.value) return;
    
    stopAnimation();
    gsap.set(elementRef.value, {
      backgroundColor: '#E6A23C',
      boxShadow: '0 0 8px rgba(230, 162, 60, 0.5)',
    });
  }

  function stopAnimation(): void {
    if (currentTween) {
      currentTween.kill();
      currentTween = null;
    }
  }

  onUnmounted(() => {
    stopAnimation();
  });

  return { setOnline, setOffline, setAlarm, setWarning, stopAnimation };
}

export default {
  useAlarmPulse,
  useBlinkAnimation,
  useCounterAnimation,
  useFadeIn,
  useStaggerAnimation,
  useEquipmentAnimation,
  useChartAnimation,
  useStatusIndicator,
};
