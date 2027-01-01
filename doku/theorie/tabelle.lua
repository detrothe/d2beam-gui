-- Jede Tabelle in ein <div class="tabelle"> setzen (nur HTML), damit breite Tabellen am Smartphone einzeln
-- waagerecht rollen statt der ganzen Seite (Stil in theorie.css). Benutzen das Handbuch und alle Tutorials.
function Table(el)
  if FORMAT:match('html') then
    return pandoc.Div({ el }, pandoc.Attr('', { 'tabelle' }))
  end
  return el
end
