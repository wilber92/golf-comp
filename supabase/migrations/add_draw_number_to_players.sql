alter table players
  add column draw_number int check (draw_number between 1 and 16);
