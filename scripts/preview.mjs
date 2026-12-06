import { resolve } from 'node:path';
import { serve } from './server.mjs';

serve(resolve(import.meta.dirname, '../dist'), Number(process.env.PORT) || 4173);
