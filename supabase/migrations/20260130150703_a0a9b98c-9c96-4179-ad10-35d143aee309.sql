-- Create user categories enum
CREATE TYPE public.electricity_category AS ENUM ('domestic', 'commercial', 'hostel', 'shop');

-- Create profiles table for user data
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  full_name TEXT,
  electricity_category electricity_category NOT NULL DEFAULT 'domestic',
  preferred_language TEXT DEFAULT 'en',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create consumption data table
CREATE TABLE public.consumption_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  consumption_date DATE NOT NULL,
  units_consumed NUMERIC(10, 2) NOT NULL CHECK (units_consumed >= 0),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, consumption_date)
);

-- Create predictions table
CREATE TABLE public.predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  prediction_date DATE NOT NULL,
  predicted_units NUMERIC(10, 2) NOT NULL,
  predicted_cost NUMERIC(12, 2) NOT NULL,
  confidence_score NUMERIC(5, 2),
  model_used TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, prediction_date)
);

-- Create tariff configuration table
CREATE TABLE public.tariff_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category electricity_category NOT NULL,
  slab_start INTEGER NOT NULL,
  slab_end INTEGER,
  rate_per_unit NUMERIC(8, 2) NOT NULL,
  fixed_charge NUMERIC(10, 2) DEFAULT 0,
  free_units INTEGER DEFAULT 0,
  effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
  effective_to DATE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consumption_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tariff_config ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Consumption data policies
CREATE POLICY "Users can view own consumption data" ON public.consumption_data
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own consumption data" ON public.consumption_data
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own consumption data" ON public.consumption_data
  FOR DELETE USING (auth.uid() = user_id);

-- Predictions policies
CREATE POLICY "Users can view own predictions" ON public.predictions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own predictions" ON public.predictions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own predictions" ON public.predictions
  FOR DELETE USING (auth.uid() = user_id);

-- Tariff config is public read
CREATE POLICY "Anyone can view active tariffs" ON public.tariff_config
  FOR SELECT USING (is_active = true);

-- Create function to handle profile creation on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name');
  RETURN NEW;
END;
$$;

-- Create trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add updated_at trigger to profiles
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default TANGEDCO tariff slabs for domestic category
INSERT INTO public.tariff_config (category, slab_start, slab_end, rate_per_unit, fixed_charge, free_units, is_active) VALUES
  ('domestic', 0, 100, 0.00, 0.00, 100, true),
  ('domestic', 101, 200, 2.25, 50.00, 0, true),
  ('domestic', 201, 500, 4.50, 100.00, 0, true),
  ('domestic', 501, NULL, 6.60, 150.00, 0, true),
  ('commercial', 0, 100, 5.00, 100.00, 0, true),
  ('commercial', 101, 500, 7.50, 200.00, 0, true),
  ('commercial', 501, NULL, 9.00, 300.00, 0, true),
  ('hostel', 0, 200, 3.50, 75.00, 0, true),
  ('hostel', 201, NULL, 5.50, 125.00, 0, true),
  ('shop', 0, 100, 4.50, 80.00, 0, true),
  ('shop', 101, 500, 6.50, 150.00, 0, true),
  ('shop', 501, NULL, 8.00, 250.00, 0, true);