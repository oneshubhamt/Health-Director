import { createAppRuntime } from './core/state.ts';
import { bootstrapApp } from './ui/app.ts';

const runtime = createAppRuntime();
bootstrapApp(runtime);
