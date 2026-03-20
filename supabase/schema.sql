-- Languages
create table languages (
  id text primary key, -- 'portuguese' | 'mandarin'
  name text not null,
  native_name text not null,
  flag text not null
);

insert into languages values
  ('portuguese', 'Portuguese', 'Português', '🇵🇹'),
  ('mandarin', 'Mandarin', '普通话', '🇨🇳');

-- Levels (themes)
create table levels (
  id uuid primary key default gen_random_uuid(),
  language_id text references languages(id) not null,
  position integer not null,
  title text not null,
  description text not null,
  unique(language_id, position)
);

-- Lessons (within a level)
create table lessons (
  id uuid primary key default gen_random_uuid(),
  level_id uuid references levels(id) on delete cascade not null,
  position integer not null,
  title text not null,
  generated boolean default false,
  unique(level_id, position)
);

-- Vocabulary items
create table vocabulary (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid references lessons(id) on delete cascade not null,
  target_text text not null,      -- word/phrase in target language
  romanisation text,               -- pinyin for Mandarin, null for Portuguese
  english text not null,
  position integer not null
);

-- Exercises
create table exercises (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid references lessons(id) on delete cascade not null,
  position integer not null,
  type text not null check (type in ('word_intro', 'matching', 'multiple_choice', 'fill_blank', 'translate_to_english', 'translate_to_target')),
  prompt text,                     -- question or sentence shown
  prompt_romanisation text,        -- pinyin for prompt if Mandarin
  correct_answer text not null,
  options jsonb,                   -- for multiple_choice and matching: array of strings
  blank_position integer           -- for fill_blank: which word is blanked
);

-- User progress
create table user_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  lesson_id uuid references lessons(id) on delete cascade not null,
  completed boolean default false,
  completed_at timestamptz,
  unique(user_id, lesson_id)
);

-- Custom text lessons (user-generated from pasted text)
create table custom_lessons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  language_id text references languages(id) not null,
  title text not null,
  source_text text not null,
  created_at timestamptz default now()
);

create table custom_exercises (
  id uuid primary key default gen_random_uuid(),
  custom_lesson_id uuid references custom_lessons(id) on delete cascade not null,
  position integer not null,
  type text not null check (type in ('word_intro', 'matching', 'multiple_choice', 'fill_blank', 'translate_to_english', 'translate_to_target')),
  prompt text,
  prompt_romanisation text,
  correct_answer text not null,
  options jsonb,
  blank_position integer
);

create table custom_lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  custom_lesson_id uuid references custom_lessons(id) on delete cascade not null,
  completed boolean default false,
  completed_at timestamptz,
  unique(user_id, custom_lesson_id)
);

-- RLS policies
alter table user_progress enable row level security;
alter table custom_lessons enable row level security;
alter table custom_exercises enable row level security;
alter table custom_lesson_progress enable row level security;

create policy "Users can read own progress" on user_progress for select using (auth.uid() = user_id);
create policy "Users can insert own progress" on user_progress for insert with check (auth.uid() = user_id);
create policy "Users can update own progress" on user_progress for update using (auth.uid() = user_id);

create policy "Users can read own custom lessons" on custom_lessons for select using (auth.uid() = user_id);
create policy "Users can insert own custom lessons" on custom_lessons for insert with check (auth.uid() = user_id);
create policy "Users can delete own custom lessons" on custom_lessons for delete using (auth.uid() = user_id);

create policy "Users can read exercises of own custom lessons" on custom_exercises for select
  using (exists (select 1 from custom_lessons where custom_lessons.id = custom_lesson_id and custom_lessons.user_id = auth.uid()));

create policy "Users can insert exercises for own custom lessons" on custom_exercises for insert
  with check (exists (select 1 from custom_lessons where custom_lessons.id = custom_lesson_id and custom_lessons.user_id = auth.uid()));

create policy "Users can read own custom progress" on custom_lesson_progress for select using (auth.uid() = user_id);
create policy "Users can insert own custom progress" on custom_lesson_progress for insert with check (auth.uid() = user_id);
create policy "Users can update own custom progress" on custom_lesson_progress for update using (auth.uid() = user_id);

-- Public read on curriculum tables
alter table languages enable row level security;
alter table levels enable row level security;
alter table lessons enable row level security;
alter table vocabulary enable row level security;
alter table exercises enable row level security;

create policy "Public read languages" on languages for select using (true);
create policy "Public read levels" on levels for select using (true);
create policy "Public read lessons" on lessons for select using (true);
create policy "Public read vocabulary" on vocabulary for select using (true);
create policy "Public read exercises" on exercises for select using (true);

-- Service role can write curriculum (for generation script)
create policy "Service role write levels" on levels for all using (true);
create policy "Service role write lessons" on lessons for all using (true);
create policy "Service role write vocabulary" on vocabulary for all using (true);
create policy "Service role write exercises" on exercises for all using (true);
