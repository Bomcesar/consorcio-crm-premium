-- Fix get_current_user_profile to use SECURITY DEFINER (bypasses RLS)
CREATE OR REPLACE FUNCTION get_current_user_profile() 
RETURNS TEXT 
LANGUAGE plpgsql 
SECURITY DEFINER
SET search_path = public
AS $$ 
DECLARE 
  v_perfil TEXT; 
BEGIN 
  SELECT perfil INTO v_perfil FROM public.profiles WHERE id = auth.uid(); 
  RETURN v_perfil; 
END; 
$$;

-- Fix is_admin to use SECURITY DEFINER
CREATE OR REPLACE FUNCTION is_admin() 
RETURNS BOOLEAN 
LANGUAGE plpgsql 
SECURITY DEFINER
SET search_path = public
AS $$ 
BEGIN 
  RETURN public.get_current_user_profile() = 'Administrador'; 
END; 
$$;

-- Fix is_gestor to use SECURITY DEFINER
CREATE OR REPLACE FUNCTION is_gestor() 
RETURNS BOOLEAN 
LANGUAGE plpgsql 
SECURITY DEFINER
SET search_path = public
AS $$ 
BEGIN 
  RETURN public.get_current_user_profile() = 'Gestor'; 
END; 
$$;

-- Simplify the "Authenticated users can view own profile" policy to not reference profiles table
DROP POLICY IF EXISTS "Authenticated users can view own profile" ON public.profiles;
CREATE POLICY "Authenticated users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

-- The "Admins can view all profiles" policy should work now with the fixed is_admin()
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT USING (is_admin());

-- Fix update policies similarly
DROP POLICY IF EXISTS "Authenticated users can update own profile" ON public.profiles;
CREATE POLICY "Authenticated users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Admins can update any profile" ON public.profiles;
CREATE POLICY "Admins can update any profile" ON public.profiles
  FOR UPDATE USING (is_admin());