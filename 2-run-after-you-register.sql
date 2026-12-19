-- Run ONCE after you have signed up in the app. Replace the email with yours.
-- This makes you the Katic Media platform admin (extend trials, record payments, suspend).
insert into platform_admins(user_id)
select id from auth.users where lower(email)=lower('YOU@EXAMPLE.COM')
on conflict do nothing;
