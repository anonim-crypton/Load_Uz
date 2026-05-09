import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://yeuwyaopdinogcjwafou.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlldXd5YW9wZGlub2djandhZm91Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc3ODc4MDMsImV4cCI6MjA5MzM2MzgwM30.5juqbXeBQAxk9_1OCYIZAbENXWxPP2FSNKrpyKM5vrs';

const supabase = createClient(supabaseUrl, supabaseAnonKey);
export default supabase;
