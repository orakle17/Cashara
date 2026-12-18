-- Pidgin corrections from the founders' review: "E common" reads better as "Na normal thing".
update public.guides
  set body = replace(body, 'E common for Nigeria, and e no be bad mark.', 'Na normal thing for Nigeria, and e no be bad mark.')
  where slug = 'what-is-a-credit-report' and language = 'pcm';
