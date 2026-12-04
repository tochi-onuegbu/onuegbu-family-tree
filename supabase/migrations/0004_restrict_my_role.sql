-- my_role() only reports the caller's own role, but there is no reason for
-- signed-out visitors to call it.
revoke execute on function public.my_role() from public, anon;
grant execute on function public.my_role() to authenticated;
