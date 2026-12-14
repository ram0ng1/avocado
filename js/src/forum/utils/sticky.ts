/**
 * Ordem de fixação das listas do tema.
 *
 * O flarum/sticky marca `isSticky`. O huseyinfiliz/stickiest acrescenta o
 * "super fixado" (`isStickiest`), acima de tudo, e o fixado só nas tags
 * escolhidas (`isTagSticky` + `stickyTagIds`), que sobe só na página dessas
 * tags. Os três estados são exclusivos: com o Stickiest, um super fixado ou
 * fixado por tag chega com `isSticky` falso, então ordenar só por `isSticky`
 * jogava esses tópicos para baixo dos fixados comuns.
 */

/**
 * Peso de fixação de uma discussão: 3 super fixado, 2 fixado na tag da lista,
 * 1 fixado, 0 o resto. `tagId` é a tag da página, quando a lista é de uma tag.
 */
export function stickyRank(discussion: any, tagId?: string | null): number {
  if (discussion?.attribute?.('isStickiest')) return 3;

  if (tagId && discussion?.attribute?.('isTagSticky')) {
    const ids = discussion.attribute('stickyTagIds');

    if (Array.isArray(ids) && ids.some((id: unknown) => String(id) === String(tagId))) return 2;
  }

  return discussion?.isSticky?.() ? 1 : 0;
}
