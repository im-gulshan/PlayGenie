import {
  Given as CucumberGiven,
  When as CucumberWhen,
  Then as CucumberThen,
} from '@cucumber/cucumber';

export interface StepOptions {
  timeout?: number;
  wrapperOptions?: Record<string, unknown>;
}

export interface TypedStepFn<TWorld> {
  (
    pattern: string | RegExp,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    code: (this: TWorld, ...args: any[]) => void | Promise<void>,
  ): void;
  (
    pattern: string | RegExp,
    options: StepOptions,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    code: (this: TWorld, ...args: any[]) => void | Promise<void>,
  ): void;
}

/**
 * Create strongly-typed Cucumber step wrappers bound to a product's World type.
 * Eliminates duplicating wrapper boilerplate across products.
 */
export function createTypedSteps<TWorld>() {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const Given: TypedStepFn<TWorld> = (...args: any[]) => (CucumberGiven as any)(...args);
  const When: TypedStepFn<TWorld> = (...args: any[]) => (CucumberWhen as any)(...args);
  const Then: TypedStepFn<TWorld> = (...args: any[]) => (CucumberThen as any)(...args);
  /* eslint-enable @typescript-eslint/no-explicit-any */
  return { Given, When, Then };
}
