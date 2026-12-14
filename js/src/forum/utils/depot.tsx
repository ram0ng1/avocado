/**
 * Compatibilidade com o ernestdefoe/depot.
 *
 * As páginas do Depot trazem o próprio hero (o destaque/banner da categoria e,
 * na página do arquivo, o título com os botões de download) e, no índice, a
 * própria sidebar (botão "Enviar" e as categorias). O tema tira o hero e troca
 * a sidebar em toda página de extensão, o que deixava o Depot sem o banner e
 * sem os controles. Aqui o hero fica, e a sidebar volta como barra horizontal
 * abaixo dele, como no linkrobins/support e no índice do linkrobins/wiki.
 */
import type Mithril from 'mithril';

const EXTENSION_ID = 'ernestdefoe-depot';

/** Classes que a extensão põe no PageStructure do índice e do arquivo. */
const INDEX_PAGE_CLASS = 'DepotPage';
const FILE_PAGE_CLASS = 'DepotFilePage';

/** A extensão está ativa? Mesma checagem do support e do wiki. */
export function depotEnabled(): boolean {
  return EXTENSION_ID in ((flarum as any)?.extensions ?? {});
}

function hasClass(className: string | null | undefined, name: string): boolean {
  return !!className && className.split(/\s+/).includes(name);
}

/** O índice do Depot (todas, filtro ou categoria)? */
export function isDepotIndexPage(className?: string | null): boolean {
  return hasClass(className, INDEX_PAGE_CLASS) && depotEnabled();
}

/** A página de um arquivo do Depot? */
export function isDepotFilePage(className?: string | null): boolean {
  return hasClass(className, FILE_PAGE_CLASS) && depotEnabled();
}

/** Qualquer página do Depot (as duas trazem o próprio hero com o título). */
export function isDepotPage(className?: string | null): boolean {
  return isDepotIndexPage(className) || isDepotFilePage(className);
}

/**
 * A sidebar do índice do Depot, embrulhada como barra de controles. Null fora
 * do índice e quando a página não mandou sidebar.
 */
export function depotToolbar(page: any): Mithril.Children {
  if (!isDepotIndexPage(page?.attrs?.className)) return null;

  const sidebar = page?.attrs?.sidebar;

  if (typeof sidebar !== 'function') return null;

  return <div className="AvocadoDepot-toolbar">{sidebar()}</div>;
}
