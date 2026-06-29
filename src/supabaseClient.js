import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://nyrehdekqpfaiisswmjm.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im55cmVoZGVrcXBmYWlpc3N3bWptIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ4Mjg1NjksImV4cCI6MjA5MDQwNDU2OX0.5MuZRsH710E1vvvSSYMVm3WzU3tmiacbXRECWcZXikY'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
