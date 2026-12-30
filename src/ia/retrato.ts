/** Prompt mestre do Guia de Arte do jogo, "Painterly Storybook Fantasy". Mudanças de estilo entram aqui, e só aqui. */
const DIRECAO = `ART DIRECTION: PAINTERLY STORYBOOK FANTASY
Create a high-quality 2D fantasy RPG illustration following a consistent hand-painted visual identity.

ART STYLE
Stylized semi-realistic fantasy illustration, traditional gouache painting translated into digital art, expressive angular shapes, elegant simplified anatomy, graphic silhouettes, visible dry brush strokes, subtle paper grain, delicate broken ink outlines and painterly color blocking.

SHADING AND LIGHTING
Use two to three distinct shadow values, angular shadow planes, warm natural lighting, subtle reflected light, controlled highlights and soft atmospheric depth. Preserve visible brushwork and handcrafted imperfections.

CHARACTERS
Expressive faces, distinctive facial structures, natural human proportions, slightly elongated silhouettes, stylized hair grouped into expressive shapes, readable costume design, layered medieval fabrics, functional accessories and believable movement.

ENVIRONMENTS
Whimsical medieval fantasy architecture, atmospheric perspective, hand-painted landscapes, organic vegetation, simplified geometric structures, expressive clouds, layered mountains and a strong sense of adventure.

ITEMS AND EQUIPMENT
Handcrafted medieval objects, clear silhouettes, simplified material rendering, painted wood grain, aged brass, leather, steel and restrained ornamentation. Maintain readability at small game inventory sizes.

COLOR PALETTE
Warm ivory #F5E6D2, dark espresso brown #38251F, midnight navy blue #303455, antique gold #DDA34B, vermilion red #BC482D, muted sage green #818971, sky blue #83B9DB and soft lavender #BAA4D4.

VISUAL CONSISTENCY
Maintain the same artistic language, brushwork, anatomy, color treatment, lighting principles and level of detail across every illustration. Match the brushwork and visual language of the reference. Do not reuse its characters, costumes or emblems unless requested. Preserve established character designs and equipment.`

const EVITAR = 'AVOID: Photorealism, hyperrealism, 3D rendering, CGI, plastic materials, glossy surfaces, generic anime, oversized eyes, chibi proportions, thick black outlines, excessive gradients, airbrushed skin, excessive detail, neon colors, cyberpunk, modern clothing, overly saturated colors, dramatic cinematic filters, excessive bloom, artificial sharpening, inconsistent anatomy, inconsistent character design, duplicated equipment, watermarks, signatures.'

/** O que vai anexado: nada, só a arte do guia, ou também o retrato atual, para mudar um detalhe sem trocar de rosto. */
export type Anexos = 'nenhum' | 'estilo' | 'estilo e retrato'

export function pedidoDeRetrato(quem: string, mudanca: string, animal: boolean, anexos: Anexos = 'nenhum'): string {
  const pedido = mudanca.trim()
  return [
    DIRECAO,
    anexos === 'nenhum' ? 'REFERENCE: if an image is attached, use it only for style, never for faces, costumes or emblems.'
      : `REFERENCE: the first attached image shows three other characters of this game. Use it only for style, never for faces, costumes or emblems.${anexos === 'estilo e retrato' ? ' The second attached image is the current portrait of this same character. Keep the face, hair, costume and equipment, and change only what is requested below.' : ''}`,
    `SUBJECT: one original ${animal ? 'animal or creature' : 'character'} for a tabletop fantasy RPG. Follow the species, apparent age, gender, skin, hair, eyes, marks, clothes and objects described here, in Brazilian Portuguese. Do not resemble any existing character or real person.\n${quem.trim()}`,
    pedido && `PRIORITY REQUEST: ${pedido}`,
    `COMPOSITION: RPG dialogue portrait, chest-up composition, expressive facial acting, detailed painterly face, simplified clothing shadows, three-quarter view, isolated character, transparent background, no text. Exactly one figure, nothing cropped at the top or at the sides, lower edge ending in dry brush strokes. If transparency is not possible, use a single flat #F5E6D2 background with no shadow and no scenery.`,
    EVITAR,
  ].filter(Boolean).join('\n\n')
}
