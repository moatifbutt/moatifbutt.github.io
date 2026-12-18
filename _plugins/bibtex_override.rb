# Lets _data/bibtex.yml replace the BibTeX shown by the "Bib" button of a publication.
module BibtexOverride
  def hideCustomBibtex(input)
    key = input.to_s[/\A\s*@\w+\{\s*([^,\s]+)/, 1]
    overrides = @context.registers[:site].data["bibtex"] || {}
    overrides[key] || super
  end
end

# Registered after all gems are loaded, so that `super` is the theme's own filter.
Jekyll::Hooks.register :site, :after_init do
  Liquid::Template.register_filter(BibtexOverride)
end
