import { act, renderHook } from "@testing-library/react";

import { useAnimatedValue } from "#hooks/use-animated-value";
import { stubReducedMotion } from "#tests/unit/support/reduced-motion";

describe("useAnimatedValue", () => {
  let originalRequestAnimationFrame: typeof window.requestAnimationFrame;
  let originalCancelAnimationFrame: typeof window.cancelAnimationFrame;
  let originalPerformanceNow: typeof performance.now;

  // Improve mocks to ensure proper functionality
  let animationFrameCallback: ((time: number) => void) | null = null;

  const requestAnimationFrameMock = vi.fn((callback: FrameRequestCallback): number => {
    animationFrameCallback = callback;

    return 1; // Return a fake ID
  });

  const cancelAnimationFrameMock = vi.fn();

  // Mock for performance.now
  let currentTime: number;
  let performanceNowMock: () => number;

  beforeEach(() => {
    vi.useFakeTimers();

    // Initialize mocks and time
    currentTime = 0;
    performanceNowMock = () => currentTime;

    // Store original functions
    originalRequestAnimationFrame = window.requestAnimationFrame;
    originalCancelAnimationFrame = window.cancelAnimationFrame;
    originalPerformanceNow = performance.now.bind(performance);

    // Assign mock functions
    window.requestAnimationFrame = requestAnimationFrameMock;
    window.cancelAnimationFrame = cancelAnimationFrameMock;
    performance.now = performanceNowMock;

    // Reset mocks and time
    currentTime = 0;
    animationFrameCallback = null;
    vi.clearAllMocks();
  });

  afterEach(() => {
    // Restore original functions
    window.requestAnimationFrame = originalRequestAnimationFrame;
    window.cancelAnimationFrame = originalCancelAnimationFrame;
    performance.now = originalPerformanceNow;

    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  test("returns the target value immediately when animated is false", () => {
    const { result } = renderHook(() => useAnimatedValue(100, 1000, false));

    expect(result.current).toBe(100);
  });

  test("returns the target value immediately when duration <= 0", () => {
    const { result } = renderHook(() => useAnimatedValue(100, 0, true));

    expect(result.current).toBe(100);

    const { result: negativeResult } = renderHook(() => useAnimatedValue(100, -10, true));

    expect(negativeResult.current).toBe(100);
  });

  test("returns the target value immediately when there is no value change", () => {
    const { result } = renderHook(() => useAnimatedValue(100, 1000, true));

    expect(result.current).toBe(100);
  });

  test("animates the value over time", () => {
    // Start with a value of 0 and animated to 100
    const { rerender, result } = renderHook(
      ({ animated, duration, targetValue }) => useAnimatedValue(targetValue, duration, animated),
      { initialProps: { animated: true, duration: 1000, targetValue: 0 } },
    );

    // Initial value is 0
    expect(result.current).toBe(0);

    // Update to 100
    rerender({ animated: true, duration: 1000, targetValue: 100 });

    // After rerender, requestAnimationFrame should be called
    expect(requestAnimationFrameMock).toHaveBeenCalledWith(expect.any(Function));

    // Simulate the first animation frame at time 0
    act(() => {
      if (animationFrameCallback) {
        currentTime = 0;
        animationFrameCallback(currentTime);
      }
    });

    // Still 0 because no time has passed
    expect(result.current).toBe(0);

    // Simulate an animation frame in the middle (500 ms)
    act(() => {
      if (animationFrameCallback) {
        currentTime = 500; // 50% of the duration
        animationFrameCallback(currentTime);
      }
    });

    // With easeOutQuad, the value at the midpoint will be > 50% of the total value
    // Should be greater than 0 but less than 100
    expect(result.current).toBeGreaterThan(0);
    expect(result.current).toBeLessThan(100);

    // More specific check with easeOutQuad at 50% duration typically results in about 75% progress
    expect(result.current).toBeCloseTo(75, -1); // Allow for a large margin of error

    // Simulate the final animation frame (1000 ms)
    act(() => {
      if (animationFrameCallback) {
        currentTime = 1000; // 100% of the duration
        animationFrameCallback(currentTime);
      }
    });

    // After the animation ends, the value should be 100
    expect(result.current).toBe(100);
  });

  test("calls cancelAnimationFrame when unmounted", () => {
    const { rerender, unmount } = renderHook(
      ({ animated, duration, targetValue }) => useAnimatedValue(targetValue, duration, animated),
      { initialProps: { animated: true, duration: 1000, targetValue: 0 } },
    );

    rerender({ animated: true, duration: 1000, targetValue: 100 });

    unmount();

    expect(cancelAnimationFrameMock).toHaveBeenCalledWith(1);
  });

  test("stops animation when animated changes from true to false", () => {
    const { rerender, result } = renderHook(
      ({ animated, duration, targetValue }) => useAnimatedValue(targetValue, duration, animated),
      { initialProps: { animated: true, duration: 1000, targetValue: 0 } },
    );

    rerender({ animated: true, duration: 1000, targetValue: 100 });

    // Simulate part of the animation
    act(() => {
      if (animationFrameCallback) {
        currentTime = 500;
        animationFrameCallback(currentTime);
      }
    });

    // Value is in the process of animating (between 0 and 100)
    const intermediateValue = result.current;

    expect(intermediateValue).toBeGreaterThan(0);
    expect(intermediateValue).toBeLessThan(100);

    // Turn off animation
    rerender({ animated: false, duration: 1000, targetValue: 100 });

    // Value should immediately become the target value
    expect(result.current).toBe(100);
    expect(cancelAnimationFrameMock).toHaveBeenCalledWith(1);
  });

  test("changes the target value during animation", () => {
    const { rerender, result } = renderHook(
      ({ animated, duration, targetValue }) => useAnimatedValue(targetValue, duration, animated),
      { initialProps: { animated: true, duration: 1000, targetValue: 0 } },
    );

    // Update to 100
    rerender({ animated: true, duration: 1000, targetValue: 100 });

    // Simulate part of the animation
    act(() => {
      if (animationFrameCallback) {
        currentTime = 500;
        animationFrameCallback(currentTime);
      }
    });

    // Store the intermediate value
    const intermediateValue = result.current;

    // Change the target value to 200 during animation
    rerender({ animated: true, duration: 1000, targetValue: 200 });

    // Check that a new animation has started
    expect(cancelAnimationFrameMock).toHaveBeenCalledWith(1);
    expect(requestAnimationFrameMock).toHaveBeenCalledTimes(3); // Initial + after each rerender

    // Continue the new animation
    act(() => {
      if (animationFrameCallback) {
        currentTime = 1000; // Time 0 of the new animation + 500 ms
        animationFrameCallback(currentTime);
      }
    });

    // Check the animation result after 500 ms (50% of the new animation)
    // Value should be between the intermediate value and 200
    expect(result.current).toBeGreaterThan(intermediateValue);
    expect(result.current).toBeLessThan(200);

    // Complete the animation
    act(() => {
      if (animationFrameCallback) {
        currentTime = 1500; // End time of the new animation
        animationFrameCallback(currentTime);
      }
    });

    // After the animation ends, the value should be 200
    expect(result.current).toBe(200);
  });

  test("eases from the shown value when animated flips from false to true", () => {
    const { rerender, result } = renderHook(
      ({ animated, duration, targetValue }) => useAnimatedValue(targetValue, duration, animated),
      { initialProps: { animated: false, duration: 1000, targetValue: 0 } },
    );

    // Target moves while animation is off — the shown value tracks it directly
    rerender({ animated: false, duration: 1000, targetValue: 50 });

    expect(result.current).toBe(50);

    // Re-enabling animation must not snap back to the pre-move value or replay an animation
    rerender({ animated: true, duration: 1000, targetValue: 50 });

    expect(result.current).toBe(50);
    expect(requestAnimationFrameMock).not.toHaveBeenCalled();

    // A later target change eases from the shown value, not from a stale one
    rerender({ animated: true, duration: 1000, targetValue: 100 });

    act(() => {
      if (animationFrameCallback) {
        currentTime = 500;
        animationFrameCallback(currentTime);
      }
    });

    // Mid-animation the value sits between the shown start (50) and the target (100)
    expect(result.current).toBeGreaterThan(50);
    expect(result.current).toBeLessThan(100);

    act(() => {
      if (animationFrameCallback) {
        currentTime = 1000;
        animationFrameCallback(currentTime);
      }
    });

    expect(result.current).toBe(100);
  });

  test("changes duration during animation", () => {
    const { rerender, result } = renderHook(
      ({ animated, duration, targetValue }) => useAnimatedValue(targetValue, duration, animated),
      { initialProps: { animated: true, duration: 1000, targetValue: 0 } },
    );

    // Update to 100 with a 1000 ms duration
    rerender({ animated: true, duration: 1000, targetValue: 100 });

    // Simulate part of the animation
    act(() => {
      if (animationFrameCallback) {
        currentTime = 500;
        animationFrameCallback(currentTime);
      }
    });

    // Change duration to 2000 ms during animation
    rerender({ animated: true, duration: 2000, targetValue: 100 });

    // Continue animation with the new duration
    act(() => {
      if (animationFrameCallback) {
        currentTime = 1500; // 75% of the new duration (1500/2000)
        animationFrameCallback(currentTime);
      }
    });

    // With easeOutQuad at 75% of the duration, the value will be close to the target
    expect(result.current).toBeGreaterThan(75);
    expect(result.current).toBeLessThan(100);

    // Complete the animation
    act(() => {
      if (animationFrameCallback) {
        currentTime = 2500; // End time of the new animation
        animationFrameCallback(currentTime);
      }
    });

    // After the animation ends, the value should be 100
    expect(result.current).toBe(100);
  });

  test("jumps to a new target for people who ask for less motion", () => {
    stubReducedMotion(true);

    const { rerender, result } = renderHook(({ targetValue }) => useAnimatedValue(targetValue, 1000, true), {
      initialProps: { targetValue: 0 },
    });

    rerender({ targetValue: 100 });

    expect(result.current).toBe(100);
    expect(requestAnimationFrameMock).not.toHaveBeenCalled();
  });
});
