import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

type ScrollRevealProps = {
  children: ReactNode;
  delay?: number;
  fast?: boolean;
  scrollDelay?: number;
};

export function ScrollReveal({
  children,
  delay = 0,
  fast = false,
  scrollDelay = 0,
}: ScrollRevealProps) {
  const elementRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const initialBounds = element.getBoundingClientRect();
    const startsInViewport =
      initialBounds.top < window.innerHeight && initialBounds.bottom > 0;

    if (typeof window.IntersectionObserver !== "function") {
      const frame = window.requestAnimationFrame(() => setIsVisible(true));
      return () => window.cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        const activeDelay = startsInViewport ? delay : scrollDelay;
        element.style.setProperty(
          "--te-reveal-delay",
          `${Math.min(Math.max(activeDelay, 0), 5500)}ms`,
        );
        setIsVisible(true);
        observer.unobserve(entry.target);
      },
      { threshold: 0.12, rootMargin: "0px 0px -32px 0px" },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [delay, scrollDelay]);

  const style = {
    "--te-reveal-delay": `${Math.min(Math.max(delay, 0), 5500)}ms`,
  } as CSSProperties;

  return (
    <div
      ref={elementRef}
      className={`te-reveal${fast ? " te-reveal--fast" : ""}${isVisible ? " is-visible" : ""}`}
      style={style}
    >
      {children}
    </div>
  );
}
