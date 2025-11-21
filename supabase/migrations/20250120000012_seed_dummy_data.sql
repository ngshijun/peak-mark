-- Seed dummy data for testing
-- This migration creates sample subjects, topics, and questions
-- Note: Grade levels (Year 1-6) already exist from the create_grade_levels migration

DO $$
DECLARE
  admin_user_id UUID;

  -- Grade Level IDs (these already exist)
  year_1_id UUID;
  year_2_id UUID;
  year_3_id UUID;

  -- Subject IDs
  math_1_id UUID;
  math_2_id UUID;
  math_3_id UUID;
  science_1_id UUID;
  science_2_id UUID;
  english_1_id UUID;

  -- Topic IDs
  addition_id UUID;
  subtraction_id UUID;
  multiplication_id UUID;
  division_id UUID;
  fractions_id UUID;
  decimals_id UUID;
  plants_id UUID;
  animals_id UUID;
  grammar_id UUID;
  vocab_id UUID;
BEGIN
  -- Get the first admin user, or create a system user if none exists
  SELECT id INTO admin_user_id
  FROM profiles
  WHERE role = 'admin'
  LIMIT 1;

  -- If no admin exists, we'll use a placeholder UUID (this should be replaced in production)
  IF admin_user_id IS NULL THEN
    -- Create a system admin user placeholder
    admin_user_id := gen_random_uuid();
    INSERT INTO profiles (id, role, full_name, date_of_birth, grade_level, created_at, updated_at)
    VALUES (admin_user_id, 'admin', 'System Admin', '1990-01-01', 1, NOW(), NOW())
    ON CONFLICT (id) DO NOTHING;
  END IF;

  -- Get existing Grade Level IDs
  SELECT id INTO year_1_id FROM grade_levels WHERE name = 'Year 1';
  SELECT id INTO year_2_id FROM grade_levels WHERE name = 'Year 2';
  SELECT id INTO year_3_id FROM grade_levels WHERE name = 'Year 3';

  -- Insert Subjects
  INSERT INTO subjects (grade_level_id, name, icon)
  VALUES
    (year_1_id, 'Mathematics', 'calculator'),
    (year_2_id, 'Mathematics', 'calculator'),
    (year_3_id, 'Mathematics', 'calculator'),
    (year_1_id, 'Science', 'microscope'),
    (year_2_id, 'Science', 'microscope'),
    (year_1_id, 'English', 'book')
  ON CONFLICT (grade_level_id, name) DO NOTHING;

  -- Get Subject IDs
  SELECT id INTO math_1_id FROM subjects WHERE name = 'Mathematics' AND grade_level_id = year_1_id;
  SELECT id INTO math_2_id FROM subjects WHERE name = 'Mathematics' AND grade_level_id = year_2_id;
  SELECT id INTO math_3_id FROM subjects WHERE name = 'Mathematics' AND grade_level_id = year_3_id;
  SELECT id INTO science_1_id FROM subjects WHERE name = 'Science' AND grade_level_id = year_1_id;
  SELECT id INTO science_2_id FROM subjects WHERE name = 'Science' AND grade_level_id = year_2_id;
  SELECT id INTO english_1_id FROM subjects WHERE name = 'English' AND grade_level_id = year_1_id;

  -- Insert Topics
  INSERT INTO topics (subject_id, name, description)
  VALUES
    (math_1_id, 'Addition', 'Basic addition operations'),
    (math_1_id, 'Subtraction', 'Basic subtraction operations'),
    (math_2_id, 'Multiplication', 'Introduction to multiplication'),
    (math_2_id, 'Division', 'Introduction to division'),
    (math_3_id, 'Fractions', 'Understanding fractions'),
    (math_3_id, 'Decimals', 'Introduction to decimals'),
    (science_1_id, 'Plants', 'Plant life and growth'),
    (science_2_id, 'Animals', 'Animal classification'),
    (english_1_id, 'Grammar', 'Basic grammar rules'),
    (english_1_id, 'Vocabulary', 'Building vocabulary')
  ON CONFLICT (subject_id, name) DO NOTHING;

  -- Get Topic IDs
  SELECT id INTO addition_id FROM topics WHERE name = 'Addition';
  SELECT id INTO subtraction_id FROM topics WHERE name = 'Subtraction';
  SELECT id INTO multiplication_id FROM topics WHERE name = 'Multiplication';
  SELECT id INTO division_id FROM topics WHERE name = 'Division';
  SELECT id INTO fractions_id FROM topics WHERE name = 'Fractions';
  SELECT id INTO decimals_id FROM topics WHERE name = 'Decimals';
  SELECT id INTO plants_id FROM topics WHERE name = 'Plants';
  SELECT id INTO animals_id FROM topics WHERE name = 'Animals';
  SELECT id INTO grammar_id FROM topics WHERE name = 'Grammar';
  SELECT id INTO vocab_id FROM topics WHERE name = 'Vocabulary';

  -- Insert Questions for Addition (Multiple Choice and Fill in Blank)
  INSERT INTO questions (topic_id, type, question_text, options, correct_answer, explanation, created_by)
  VALUES
    (addition_id, 'multiple_choice', 'What is 5 + 3?', '["6", "7", "8", "9"]', '8', 'When you add 5 and 3, you get 8.', admin_user_id),
    (addition_id, 'multiple_choice', 'What is 10 + 7?', '["15", "16", "17", "18"]', '17', 'Adding 10 and 7 gives you 17.', admin_user_id),
    (addition_id, 'fill_in_blank', 'What is 4 + 2?', '[]', '6', 'The sum of 4 and 2 is 6.', admin_user_id),
    (addition_id, 'multiple_choice', 'What is 8 + 6?', '["12", "13", "14", "15"]', '14', '8 plus 6 equals 14.', admin_user_id),
    (addition_id, 'fill_in_blank', 'What is 9 + 5?', '[]', '14', '9 plus 5 equals 14.', admin_user_id),
    (addition_id, 'multiple_choice', 'What is 3 + 3?', '["5", "6", "7", "8"]', '6', '3 plus 3 equals 6.', admin_user_id),
    (addition_id, 'multiple_choice', 'What is 7 + 8?', '["13", "14", "15", "16"]', '15', 'Adding 7 and 8 gives 15.', admin_user_id),
    (addition_id, 'fill_in_blank', 'What is 6 + 6?', '[]', '12', 'Double 6 is 12.', admin_user_id),
    (addition_id, 'multiple_choice', 'What is 2 + 9?', '["10", "11", "12", "13"]', '11', '2 plus 9 equals 11.', admin_user_id),
    (addition_id, 'fill_in_blank', 'What is 5 + 5?', '[]', '10', 'Double 5 is 10.', admin_user_id);

  -- Insert Questions for Subtraction
  INSERT INTO questions (topic_id, type, question_text, options, correct_answer, explanation, created_by)
  VALUES
    (subtraction_id, 'multiple_choice', 'What is 10 - 3?', '["5", "6", "7", "8"]', '7', '10 minus 3 equals 7.', admin_user_id),
    (subtraction_id, 'multiple_choice', 'What is 15 - 8?', '["5", "6", "7", "8"]', '7', '15 minus 8 equals 7.', admin_user_id),
    (subtraction_id, 'fill_in_blank', 'What is 9 - 4?', '[]', '5', '9 minus 4 equals 5.', admin_user_id),
    (subtraction_id, 'multiple_choice', 'What is 12 - 5?', '["5", "6", "7", "8"]', '7', '12 minus 5 equals 7.', admin_user_id),
    (subtraction_id, 'fill_in_blank', 'What is 8 - 3?', '[]', '5', '8 minus 3 equals 5.', admin_user_id),
    (subtraction_id, 'multiple_choice', 'What is 14 - 6?', '["6", "7", "8", "9"]', '8', '14 minus 6 equals 8.', admin_user_id),
    (subtraction_id, 'multiple_choice', 'What is 11 - 7?', '["3", "4", "5", "6"]', '4', '11 minus 7 equals 4.', admin_user_id),
    (subtraction_id, 'fill_in_blank', 'What is 13 - 9?', '[]', '4', '13 minus 9 equals 4.', admin_user_id),
    (subtraction_id, 'multiple_choice', 'What is 16 - 9?', '["5", "6", "7", "8"]', '7', '16 minus 9 equals 7.', admin_user_id),
    (subtraction_id, 'fill_in_blank', 'What is 10 - 10?', '[]', '0', 'Any number minus itself equals 0.', admin_user_id);

  -- Insert Questions for Multiplication
  INSERT INTO questions (topic_id, type, question_text, options, correct_answer, explanation, created_by)
  VALUES
    (multiplication_id, 'multiple_choice', 'What is 3 × 4?', '["10", "11", "12", "13"]', '12', '3 times 4 equals 12.', admin_user_id),
    (multiplication_id, 'multiple_choice', 'What is 5 × 2?', '["8", "9", "10", "11"]', '10', '5 times 2 equals 10.', admin_user_id),
    (multiplication_id, 'fill_in_blank', 'What is 6 × 3?', '[]', '18', '6 times 3 equals 18.', admin_user_id),
    (multiplication_id, 'multiple_choice', 'What is 7 × 2?', '["12", "13", "14", "15"]', '14', '7 times 2 equals 14.', admin_user_id),
    (multiplication_id, 'fill_in_blank', 'What is 4 × 4?', '[]', '16', '4 times 4 equals 16.', admin_user_id),
    (multiplication_id, 'multiple_choice', 'What is 8 × 3?', '["21", "22", "23", "24"]', '24', '8 times 3 equals 24.', admin_user_id),
    (multiplication_id, 'multiple_choice', 'What is 9 × 2?', '["16", "17", "18", "19"]', '18', '9 times 2 equals 18.', admin_user_id),
    (multiplication_id, 'fill_in_blank', 'What is 5 × 5?', '[]', '25', '5 times 5 equals 25.', admin_user_id),
    (multiplication_id, 'multiple_choice', 'What is 6 × 4?', '["22", "23", "24", "25"]', '24', '6 times 4 equals 24.', admin_user_id),
    (multiplication_id, 'fill_in_blank', 'What is 7 × 3?', '[]', '21', '7 times 3 equals 21.', admin_user_id);

  -- Insert Questions for Division
  INSERT INTO questions (topic_id, type, question_text, options, correct_answer, explanation, created_by)
  VALUES
    (division_id, 'multiple_choice', 'What is 12 ÷ 3?', '["2", "3", "4", "5"]', '4', '12 divided by 3 equals 4.', admin_user_id),
    (division_id, 'multiple_choice', 'What is 20 ÷ 4?', '["4", "5", "6", "7"]', '5', '20 divided by 4 equals 5.', admin_user_id),
    (division_id, 'fill_in_blank', 'What is 18 ÷ 6?', '[]', '3', '18 divided by 6 equals 3.', admin_user_id),
    (division_id, 'multiple_choice', 'What is 24 ÷ 6?', '["3", "4", "5", "6"]', '4', '24 divided by 6 equals 4.', admin_user_id),
    (division_id, 'fill_in_blank', 'What is 15 ÷ 5?', '[]', '3', '15 divided by 5 equals 3.', admin_user_id),
    (division_id, 'multiple_choice', 'What is 16 ÷ 4?', '["3", "4", "5", "6"]', '4', '16 divided by 4 equals 4.', admin_user_id),
    (division_id, 'multiple_choice', 'What is 21 ÷ 7?', '["2", "3", "4", "5"]', '3', '21 divided by 7 equals 3.', admin_user_id),
    (division_id, 'fill_in_blank', 'What is 25 ÷ 5?', '[]', '5', '25 divided by 5 equals 5.', admin_user_id),
    (division_id, 'multiple_choice', 'What is 30 ÷ 6?', '["4", "5", "6", "7"]', '5', '30 divided by 6 equals 5.', admin_user_id),
    (division_id, 'fill_in_blank', 'What is 28 ÷ 4?', '[]', '7', '28 divided by 4 equals 7.', admin_user_id);

  -- Insert Questions for Fractions
  INSERT INTO questions (topic_id, type, question_text, options, correct_answer, explanation, created_by)
  VALUES
    (fractions_id, 'multiple_choice', 'What is 1/2 + 1/2?', '["1/2", "1", "2", "1/4"]', '1', 'One half plus one half equals one whole.', admin_user_id),
    (fractions_id, 'multiple_choice', 'What is 1/4 + 1/4?', '["1/8", "1/4", "1/2", "1"]', '1/2', 'One quarter plus one quarter equals one half.', admin_user_id),
    (fractions_id, 'fill_in_blank', 'What is 2/3 of 6?', '[]', '4', 'Two thirds of 6 is 4.', admin_user_id),
    (fractions_id, 'multiple_choice', 'Which fraction is larger: 1/2 or 1/4?', '["1/2", "1/4", "They are equal", "Cannot determine"]', '1/2', 'One half (1/2) is larger than one quarter (1/4).', admin_user_id),
    (fractions_id, 'fill_in_blank', 'What is 1/2 of 10?', '[]', '5', 'Half of 10 is 5.', admin_user_id),
    (fractions_id, 'multiple_choice', 'What is 3/4 + 1/4?', '["1/2", "3/4", "1", "4/4"]', '1', 'Three quarters plus one quarter equals one whole.', admin_user_id),
    (fractions_id, 'multiple_choice', 'What is equivalent to 2/4?', '["1/2", "1/4", "2/3", "3/4"]', '1/2', '2/4 is equivalent to 1/2 when simplified.', admin_user_id),
    (fractions_id, 'fill_in_blank', 'What is 1/3 of 9?', '[]', '3', 'One third of 9 is 3.', admin_user_id),
    (fractions_id, 'multiple_choice', 'What is 1/2 + 1/4?', '["1/4", "1/2", "3/4", "1"]', '3/4', 'One half plus one quarter equals three quarters.', admin_user_id),
    (fractions_id, 'fill_in_blank', 'What is 1/4 of 8?', '[]', '2', 'One quarter of 8 is 2.', admin_user_id);

  -- Insert Questions for Plants (Science)
  INSERT INTO questions (topic_id, type, question_text, options, correct_answer, explanation, created_by)
  VALUES
    (plants_id, 'multiple_choice', 'What do plants need to grow?', '["Water and sunlight", "Only water", "Only sunlight", "Neither"]', 'Water and sunlight', 'Plants need both water and sunlight to grow healthy.', admin_user_id),
    (plants_id, 'multiple_choice', 'What part of the plant absorbs water from the soil?', '["Leaves", "Roots", "Flowers", "Stem"]', 'Roots', 'Roots absorb water and nutrients from the soil.', admin_user_id),
    (plants_id, 'fill_in_blank', 'What color are most plant leaves?', '[]', 'Green', 'Most leaves are green because of chlorophyll.', admin_user_id),
    (plants_id, 'multiple_choice', 'What do seeds need to start growing?', '["Water", "Fire", "Ice", "Wind"]', 'Water', 'Seeds need water to germinate and start growing.', admin_user_id),
    (plants_id, 'fill_in_blank', 'What gas do plants produce during photosynthesis?', '[]', 'Oxygen', 'Plants produce oxygen during photosynthesis.', admin_user_id),
    (plants_id, 'multiple_choice', 'Which part of the plant makes food?', '["Roots", "Stem", "Leaves", "Flowers"]', 'Leaves', 'Leaves make food for the plant through photosynthesis.', admin_user_id),
    (plants_id, 'multiple_choice', 'What season do many flowers bloom?', '["Winter", "Spring", "Summer", "Fall"]', 'Spring', 'Many flowers bloom in spring when weather is warm.', admin_user_id),
    (plants_id, 'fill_in_blank', 'What do we call baby plants?', '[]', 'Seedlings', 'Young plants that grow from seeds are called seedlings.', admin_user_id),
    (plants_id, 'multiple_choice', 'What carries water from roots to leaves?', '["Flowers", "Stem", "Seeds", "Soil"]', 'Stem', 'The stem carries water from the roots to the leaves.', admin_user_id),
    (plants_id, 'fill_in_blank', 'What do plants need from the sun?', '[]', 'Light', 'Plants need light from the sun for photosynthesis.', admin_user_id);

  -- Insert Questions for Animals (Science)
  INSERT INTO questions (topic_id, type, question_text, options, correct_answer, explanation, created_by)
  VALUES
    (animals_id, 'multiple_choice', 'Which animal is a mammal?', '["Fish", "Bird", "Dog", "Snake"]', 'Dog', 'Dogs are mammals - they have fur and feed milk to their babies.', admin_user_id),
    (animals_id, 'multiple_choice', 'What do herbivores eat?', '["Meat", "Plants", "Both meat and plants", "Nothing"]', 'Plants', 'Herbivores only eat plants.', admin_user_id),
    (animals_id, 'fill_in_blank', 'What do fish use to breathe underwater?', '[]', 'Gills', 'Fish breathe underwater using gills.', admin_user_id),
    (animals_id, 'multiple_choice', 'Which animal can fly?', '["Dog", "Cat", "Bird", "Fish"]', 'Bird', 'Birds have wings and can fly.', admin_user_id),
    (animals_id, 'fill_in_blank', 'What covers a bird''s body?', '[]', 'Feathers', 'Birds have feathers covering their bodies.', admin_user_id),
    (animals_id, 'multiple_choice', 'What do carnivores eat?', '["Plants", "Meat", "Rocks", "Water"]', 'Meat', 'Carnivores eat meat from other animals.', admin_user_id),
    (animals_id, 'multiple_choice', 'Which animal lives in water?', '["Lion", "Elephant", "Fish", "Monkey"]', 'Fish', 'Fish live in water their entire lives.', admin_user_id),
    (animals_id, 'fill_in_blank', 'What do we call animals that eat both plants and meat?', '[]', 'Omnivores', 'Animals that eat both plants and meat are called omnivores.', admin_user_id),
    (animals_id, 'multiple_choice', 'What do butterflies start as?', '["Eggs", "Caterpillars", "Cocoons", "All of these"]', 'All of these', 'Butterflies go through all these stages: egg, caterpillar, cocoon, then butterfly.', admin_user_id),
    (animals_id, 'fill_in_blank', 'What do baby animals need from their mothers?', '[]', 'Milk', 'Baby mammals drink milk from their mothers.', admin_user_id);

  -- Insert Questions for Grammar (English)
  INSERT INTO questions (topic_id, type, question_text, options, correct_answer, explanation, created_by)
  VALUES
    (grammar_id, 'multiple_choice', 'What is a noun?', '["An action word", "A describing word", "A person, place, or thing", "A connecting word"]', 'A person, place, or thing', 'A noun is a word that names a person, place, or thing.', admin_user_id),
    (grammar_id, 'multiple_choice', 'Which word is a verb?', '["Cat", "Happy", "Run", "Blue"]', 'Run', 'Run is a verb - it shows an action.', admin_user_id),
    (grammar_id, 'fill_in_blank', 'What punctuation mark goes at the end of a question?', '[]', '?', 'A question mark (?) goes at the end of a question.', admin_user_id),
    (grammar_id, 'multiple_choice', 'What is an adjective?', '["An action word", "A describing word", "A person", "A place"]', 'A describing word', 'An adjective describes or modifies a noun.', admin_user_id),
    (grammar_id, 'fill_in_blank', 'What do we call a word that shows action?', '[]', 'Verb', 'A verb is a word that shows action or state of being.', admin_user_id),
    (grammar_id, 'multiple_choice', 'Which sentence is correct?', '["i like cats", "I like cats", "i Like cats", "I Like Cats"]', 'I like cats', 'The pronoun "I" is always capitalized, and only the first word of a sentence needs a capital letter.', admin_user_id),
    (grammar_id, 'multiple_choice', 'What goes at the end of a statement?', '["?", "!", ".", ","]', '.', 'A period (.) goes at the end of a statement.', admin_user_id),
    (grammar_id, 'fill_in_blank', 'What is the plural of "cat"?', '[]', 'cats', 'The plural of cat is cats - we add "s" to make it plural.', admin_user_id),
    (grammar_id, 'multiple_choice', 'Which word is a pronoun?', '["Table", "Run", "She", "Happy"]', 'She', 'She is a pronoun - it replaces a noun.', admin_user_id),
    (grammar_id, 'fill_in_blank', 'What letter should we use to start a sentence?', '[]', 'Capital', 'We should start sentences with a capital letter.', admin_user_id);

  -- Insert Questions for Vocabulary (English)
  INSERT INTO questions (topic_id, type, question_text, options, correct_answer, explanation, created_by)
  VALUES
    (vocab_id, 'multiple_choice', 'What is the opposite of "hot"?', '["Warm", "Cold", "Cool", "Freezing"]', 'Cold', 'Cold is the opposite of hot.', admin_user_id),
    (vocab_id, 'multiple_choice', 'What is a synonym for "happy"?', '["Sad", "Angry", "Joyful", "Tired"]', 'Joyful', 'Joyful means the same as happy.', admin_user_id),
    (vocab_id, 'fill_in_blank', 'What is the opposite of "big"?', '[]', 'Small', 'Small is the opposite of big.', admin_user_id),
    (vocab_id, 'multiple_choice', 'What does "enormous" mean?', '["Very small", "Very big", "Very fast", "Very slow"]', 'Very big', 'Enormous means very big or huge.', admin_user_id),
    (vocab_id, 'fill_in_blank', 'What is the opposite of "fast"?', '[]', 'Slow', 'Slow is the opposite of fast.', admin_user_id),
    (vocab_id, 'multiple_choice', 'What is a synonym for "tiny"?', '["Big", "Small", "Tall", "Wide"]', 'Small', 'Tiny and small mean the same thing.', admin_user_id),
    (vocab_id, 'multiple_choice', 'What does "laugh" mean?', '["To cry", "To smile and make sounds when happy", "To sleep", "To eat"]', 'To smile and make sounds when happy', 'Laugh means to smile and make sounds when something is funny or you are happy.', admin_user_id),
    (vocab_id, 'fill_in_blank', 'What is the opposite of "day"?', '[]', 'Night', 'Night is the opposite of day.', admin_user_id),
    (vocab_id, 'multiple_choice', 'What is a baby dog called?', '["Kitten", "Puppy", "Calf", "Chick"]', 'Puppy', 'A baby dog is called a puppy.', admin_user_id),
    (vocab_id, 'fill_in_blank', 'What do we call a person who teaches?', '[]', 'Teacher', 'A person who teaches is called a teacher.', admin_user_id);

END $$;
