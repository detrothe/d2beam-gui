-- Ableitungsstrich als senkrechter Strich (gerades Hochkomma ') statt des dünnen, hoch sitzenden Prime
-- der Mathe-Schrift: in allen Formeln w' -> w + gerades ' in Textschrift. Im LaTeX/PDF \textquotesingle
-- (sonst macht fontspec daraus ein typographisches ’), in HTML (MathML) und DOCX das Zeichen selbst.
function Math(el)
  local strich = FORMAT:match('latex') and '\\text{\\textquotesingle}' or "\\text{'}"
  el.text = el.text:gsub("'", function() return strich end)
  return el
end
