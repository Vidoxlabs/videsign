'use strict';

/**
 * Nocturne Museum: Shared Deterministic Pull Adapter (ADR-029).
 *
 * Single source of truth for converting pure preview/*.html fragments into
 * audit-ready HTML, Astro (.astro), and React (.tsx) component outputs with
 * deterministic attribute normalization, text-node brace escaping, slot wiring,
 * provenance headers, and idempotent mount(root) => () => void lifecycle hooks.
 *
 * Zero dependencies, ES2021 UMD (Node CommonJS + browser globalThis.ViPullAdapter).
 */

(function attachPullAdapter(rootGlobal, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (rootGlobal && typeof rootGlobal === 'object') {
    rootGlobal.ViPullAdapter = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function createPullAdapterApi() {
  var DEFAULT_MANIFEST_VERSION = 'videsign.components-manifest/v2';

  var VOID_ELEMENTS = new Set([
    'area', 'base', 'br', 'col', 'embed', 'hr', 'img',
    'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
  ]);

  var JSX_ATTR_MAP = {
    class: 'className',
    for: 'htmlFor',
    tabindex: 'tabIndex',
    readonly: 'readOnly',
    colspan: 'colSpan',
    rowspan: 'rowSpan',
    maxlength: 'maxLength',
    minlength: 'minLength',
    autocomplete: 'autoComplete',
    autocapitalize: 'autoCapitalize',
    autofocus: 'autoFocus',
    spellcheck: 'spellCheck',
    novalidate: 'noValidate',
    popovertarget: 'popoverTarget',
    contenteditable: 'contentEditable',
    crossorigin: 'crossOrigin',
    datetime: 'dateTime',
    enctype: 'encType',
    formaction: 'formAction',
    inputmode: 'inputMode',
    srcset: 'srcSet',
    usemap: 'useMap',
    'stroke-width': 'strokeWidth',
    'stroke-linecap': 'strokeLinecap',
    'stroke-linejoin': 'strokeLinejoin',
    'stroke-dasharray': 'strokeDasharray',
    'stroke-dashoffset': 'strokeDashoffset',
    'stroke-miterlimit': 'strokeMiterlimit',
    'stroke-opacity': 'strokeOpacity',
    'fill-opacity': 'fillOpacity',
    'fill-rule': 'fillRule',
    'clip-rule': 'clipRule',
    'clip-path': 'clipPath',
    'stop-opacity': 'stopOpacity',
    'stop-color': 'stopColor',
    'marker-end': 'markerEnd',
    'marker-start': 'markerStart',
    'marker-mid': 'markerMid',
    'text-anchor': 'textAnchor',
    'dominant-baseline': 'dominantBaseline',
    'font-family': 'fontFamily',
    'font-size': 'fontSize',
    'font-weight': 'fontWeight',
    'letter-spacing': 'letterSpacing',
    'shape-rendering': 'shapeRendering',
    'color-interpolation-filters': 'colorInterpolationFilters',
    viewbox: 'viewBox',
    preserveaspectratio: 'preserveAspectRatio',
    stddeviation: 'stdDeviation',
    markerwidth: 'markerWidth',
    markerheight: 'markerHeight',
    markerunits: 'markerUnits',
    refx: 'refX',
    refy: 'refY',
    gradientunits: 'gradientUnits',
    gradienttransform: 'gradientTransform',
    patternunits: 'patternUnits',
    'xlink:href': 'xlinkHref',
    'xmlns:xlink': 'xmlnsXlink',
  };

  var CONTROLLER_REGISTRY = {
    'dist/docs-portal.js': { globalName: 'ViDocsPortal', initFn: 'initDocsPortal', importAlias: 'ViDocsPortal' },
    'dist/settings-surface.js': { globalName: 'ViSettingsSurface', initFn: 'initSettingsSurface', importAlias: 'ViSettingsSurface' },
    'dist/library-surface.js': { globalName: 'ViLibrarySurface', initFn: 'initLibrarySurface', importAlias: 'ViLibrarySurface' },
    'dist/core-components.js': { globalName: 'ViCoreComponents', initFn: 'initCoreComponents', importAlias: 'ViCoreComponents' },
    'dist/extended-primitives.js': { globalName: 'ViExtendedPrimitives', initFn: 'initExtendedPrimitives', importAlias: 'ViExtendedPrimitives' },
    'dist/workspace-components.js': { globalName: 'ViWorkspaceComponents', initFn: 'initWorkspaceComponents', importAlias: 'ViWorkspaceComponents' },
    'dist/family-contracts.js': { globalName: 'ViFamilyContracts', initFn: 'initFamilyContracts', importAlias: 'ViFamilyContracts' },
    'dist/family-surfaces.js': { globalName: 'ViFamilySurfaces', initFn: 'initFamilySurfaces', importAlias: 'ViFamilySurfaces' },
    'dist/harness-runtime.js': { globalName: 'ViHarnessRuntime', initFn: 'initHarnessRuntime', importAlias: 'ViHarnessRuntime' },
    'dist/bloom-workflows.js': { globalName: 'ViBloomWorkflows', initFn: 'initBloomWorkflows', importAlias: 'ViBloomWorkflows' },
    'dist/site-blocks.js': { globalName: 'ViSiteBlocks', initFn: 'initSiteBlocks', importAlias: 'ViSiteBlocks' },
    'preview/chat-preview.js': { globalName: 'ViChatPreview', initFn: 'initChatPreview', importAlias: 'ViChatPreview', fixture: true },
    'preview/plugins-preview.js': { globalName: 'ViPluginsPreview', initFn: 'initPluginsPreview', importAlias: 'ViPluginsPreview', fixture: true },
  };

  function componentNameFromId(id) {
    var clean = String(id || 'videsign-component')
      .replace(/^file:\/\//, '')
      .replace(/^preview\//, '')
      .replace(/\.html$/, '')
      .replace(/[^a-zA-Z0-9]+/g, ' ')
      .trim();
    if (!clean) return 'VidesignComponent';
    var pascal = clean
      .split(/\s+/)
      .map(function cap(part) {
        return part.charAt(0).toUpperCase() + part.slice(1);
      })
      .join('');
    return /^[0-9]/.test(pascal) ? ('Vi' + pascal) : pascal;
  }

  function camelCssProperty(prop) {
    var p = String(prop || '').trim();
    if (p.indexOf('--') === 0) return p;
    return p.replace(/-([a-z])/g, function (_, ch) { return ch.toUpperCase(); });
  }

  function escapeJsString(value) {
    return String(value || '')
      .replace(/\\/g, '\\\\')
      .replace(/'/g, "\\'");
  }

  function parseInlineStyleToJsx(styleStr) {
    var entries = [];
    String(styleStr || '')
      .split(';')
      .forEach(function parseDecl(decl) {
        var colon = decl.indexOf(':');
        if (colon === -1) return;
        var rawKey = decl.slice(0, colon).trim();
        var rawVal = decl.slice(colon + 1).trim();
        if (!rawKey || !rawVal) return;
        var key = camelCssProperty(rawKey);
        var formattedKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key)
          ? key
          : ("'" + escapeJsString(key) + "'");
        entries.push(formattedKey + ": '" + escapeJsString(rawVal) + "'");
      });
    return '{{ ' + entries.join(', ') + ' }}';
  }

  function escapeBracesInText(text) {
    return String(text || '').replace(/[{}]/g, function replaceBrace(ch) {
      return ch === '{' ? "{'{'}" : "{'}'}";
    });
  }

  /**
   * Tokenize HTML into comments, opening/closing tags, and text nodes.
   * Respects quoted attribute values so '>' inside attributes never splits a tag.
   */
  function tokenizeHtml(source) {
    var src = String(source || '');
    var tokens = [];
    var i = 0;
    var len = src.length;

    while (i < len) {
      var lt = src.indexOf('<', i);
      if (lt === -1) {
        tokens.push({ type: 'text', raw: src.slice(i) });
        break;
      }
      if (lt > i) {
        tokens.push({ type: 'text', raw: src.slice(i, lt) });
      }
      if (src.slice(lt, lt + 4) === '<!--') {
        var endComment = src.indexOf('-->', lt + 4);
        var cEnd = endComment === -1 ? len : endComment + 3;
        tokens.push({ type: 'comment', raw: src.slice(lt, cEnd) });
        i = cEnd;
        continue;
      }
      var nextChar = src.charAt(lt + 1);
      if (!/[a-zA-Z/]/.test(nextChar)) {
        tokens.push({ type: 'text', raw: '<' });
        i = lt + 1;
        continue;
      }
      var j = lt + 1;
      var quote = '';
      while (j < len) {
        var ch = src.charAt(j);
        if (quote) {
          if (ch === quote) quote = '';
        } else if (ch === '"' || ch === "'") {
          quote = ch;
        } else if (ch === '>') {
          break;
        }
        j += 1;
      }
      var rawTag = src.slice(lt, j < len ? j + 1 : len);
      var parsed = parseTagToken(rawTag);
      tokens.push(parsed);
      i = j < len ? j + 1 : len;
    }

    return tokens;
  }

  function parseTagToken(rawTag) {
    var isClosing = rawTag.slice(0, 2) === '</';
    if (isClosing) {
      var closeMatch = rawTag.match(/^<\/([a-zA-Z][a-zA-Z0-9:.-]*)\s*>/);
      return {
        type: 'close',
        raw: rawTag,
        tagName: closeMatch ? closeMatch[1] : '',
        lowerName: closeMatch ? closeMatch[1].toLowerCase() : '',
      };
    }
    var openMatch = rawTag.match(/^<([a-zA-Z][a-zA-Z0-9:.-]*)([\s\S]*?)(\/?)>$/);
    if (!openMatch) {
      return { type: 'text', raw: rawTag };
    }
    var tagName = openMatch[1];
    return {
      type: 'open',
      raw: rawTag,
      tagName: tagName,
      lowerName: tagName.toLowerCase(),
      attrBody: openMatch[2] || '',
      selfClosing: openMatch[3] === '/',
    };
  }

  function parseAttributes(attrBody) {
    var attrs = [];
    var s = String(attrBody || '');
    var i = 0;
    var len = s.length;

    while (i < len) {
      while (i < len && /\s/.test(s.charAt(i))) i += 1;
      if (i >= len) break;
      var startName = i;
      while (i < len && !/[\s=/>]/.test(s.charAt(i))) i += 1;
      var name = s.slice(startName, i);
      if (!name) {
        i += 1;
        continue;
      }
      while (i < len && /\s/.test(s.charAt(i))) i += 1;
      if (s.charAt(i) !== '=') {
        attrs.push({ name: name, hasValue: false, value: '', quote: '' });
        continue;
      }
      i += 1; // skip '='
      while (i < len && /\s/.test(s.charAt(i))) i += 1;
      var quote = '';
      var value = '';
      if (s.charAt(i) === '"' || s.charAt(i) === "'") {
        quote = s.charAt(i);
        i += 1;
        var valStart = i;
        while (i < len && s.charAt(i) !== quote) i += 1;
        value = s.slice(valStart, i);
        if (i < len) i += 1;
      } else {
        var unqStart = i;
        while (i < len && !/[\s>]/.test(s.charAt(i))) i += 1;
        value = s.slice(unqStart, i);
      }
      attrs.push({ name: name, hasValue: true, value: value, quote: quote || '"' });
    }

    return attrs;
  }

  function findRootSpan(tokens) {
    var rootOpenIdx = -1;
    var rootCloseIdx = -1;
    var depth = 0;
    var rootTag = '';

    for (var i = 0; i < tokens.length; i += 1) {
      var tok = tokens[i];
      if (tok.type === 'open') {
        if (rootOpenIdx === -1) {
          rootOpenIdx = i;
          rootTag = tok.lowerName;
          if (tok.selfClosing || VOID_ELEMENTS.has(tok.lowerName)) {
            rootCloseIdx = i;
            break;
          }
          depth = 1;
        } else if (!tok.selfClosing && !VOID_ELEMENTS.has(tok.lowerName)) {
          depth += 1;
        }
      } else if (tok.type === 'close' && rootOpenIdx !== -1) {
        depth -= 1;
        if (depth === 0) {
          rootCloseIdx = i;
          break;
        }
      }
    }

    return { rootOpenIdx: rootOpenIdx, rootCloseIdx: rootCloseIdx, rootTag: rootTag };
  }

  function formatJsxAttr(attr, lowerTag) {
    var rawName = attr.name;
    var lower = rawName.toLowerCase();

    if (lower === 'style' && attr.hasValue) {
      return 'style=' + parseInlineStyleToJsx(attr.value);
    }

    if (lower === 'checked' && lowerTag === 'input') {
      return attr.hasValue
        ? ('defaultChecked={' + (attr.value === 'false' ? 'false' : 'true') + '}')
        : 'defaultChecked';
    }

    var mapped = rawName;
    if (lower.indexOf('data-') !== 0 && lower.indexOf('aria-') !== 0) {
      if (Object.prototype.hasOwnProperty.call(JSX_ATTR_MAP, lower)) {
        mapped = JSX_ATTR_MAP[lower];
      }
    }

    if (!attr.hasValue) return mapped;
    var q = attr.quote === "'" ? "'" : '"';
    if (attr.value.indexOf('{') !== -1 || attr.value.indexOf('}') !== -1) {
      var escaped = attr.value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      return mapped + '={"' + escaped + '"}';
    }
    return mapped + '=' + q + attr.value + q;
  }

  function convertHtmlToJsxMarkup(rawHtml, options) {
    var opts = options || {};
    var tokens = tokenizeHtml(String(rawHtml || '').trim());
    var span = findRootSpan(tokens);
    var out = [];

    for (var i = 0; i < tokens.length; i += 1) {
      var tok = tokens[i];
      if (tok.type === 'comment') {
        var body = tok.raw.slice(4, -3).trim();
        out.push(body ? ('{/* ' + body.replace(/\*\//g, '* /') + ' */}') : '');
      } else if (tok.type === 'text') {
        out.push(escapeBracesInText(tok.raw));
      } else if (tok.type === 'close') {
        if (opts.injectChildren && i === span.rootCloseIdx && span.rootTag !== 'svg' && !VOID_ELEMENTS.has(span.rootTag)) {
          out.push('{children}');
        }
        out.push(tok.raw);
      } else if (tok.type === 'open') {
        var attrs = parseAttributes(tok.attrBody);
        var rendered = [];
        var seenLower = {};
        for (var a = 0; a < attrs.length; a += 1) {
          seenLower[attrs[a].name.toLowerCase()] = true;
          rendered.push(formatJsxAttr(attrs[a], tok.lowerName));
        }

        if (i === span.rootOpenIdx) {
          if (opts.attachRef && !seenLower.ref) rendered.unshift('ref={rootRef}');
          if (opts.injectStateProps) {
            if (!seenLower['data-theme']) rendered.push('data-theme={theme}');
            if (!seenLower['data-palette']) rendered.push('data-palette={palette}');
            if (!seenLower['data-motion']) rendered.push('data-motion={motion}');
          }
        }

        var isVoid = VOID_ELEMENTS.has(tok.lowerName);
        var suffix = (tok.selfClosing || isVoid) ? ' />' : '>';
        var attrStr = rendered.length ? (' ' + rendered.join(' ')) : '';
        out.push('<' + tok.tagName + attrStr + suffix);
      }
    }

    return out.join('');
  }

  function convertHtmlToAstroMarkup(rawHtml, options) {
    var opts = options || {};
    var tokens = tokenizeHtml(String(rawHtml || '').trim());
    var span = findRootSpan(tokens);
    var out = [];

    for (var i = 0; i < tokens.length; i += 1) {
      var tok = tokens[i];
      if (tok.type === 'comment') {
        out.push(tok.raw);
      } else if (tok.type === 'text') {
        out.push(escapeBracesInText(tok.raw));
      } else if (tok.type === 'close') {
        if (opts.injectSlot && i === span.rootCloseIdx && span.rootTag !== 'svg' && !VOID_ELEMENTS.has(span.rootTag)) {
          out.push('<slot />');
        }
        out.push(tok.raw);
        if (opts.injectSlot && i === span.rootCloseIdx && span.rootTag === 'svg') {
          out.push('\n<slot />');
        }
      } else if (tok.type === 'open') {
        if (i === span.rootOpenIdx && opts.injectStateProps) {
          var attrs = parseAttributes(tok.attrBody);
          var seenLower = {};
          for (var a = 0; a < attrs.length; a += 1) seenLower[attrs[a].name.toLowerCase()] = true;
          var extra = [];
          if (!seenLower['data-theme']) extra.push('data-theme={theme}');
          if (!seenLower['data-palette']) extra.push('data-palette={palette}');
          if (!seenLower['data-motion']) extra.push('data-motion={motion}');
          if (extra.length) {
            var base = tok.attrBody ? tok.attrBody : '';
            var end = tok.selfClosing ? ' />' : '>';
            out.push('<' + tok.tagName + base + ' ' + extra.join(' ') + end);
            if (opts.injectSlot && i === span.rootCloseIdx) out.push('\n<slot />');
            continue;
          }
        }
        out.push(tok.raw);
        if (opts.injectSlot && i === span.rootCloseIdx && (tok.selfClosing || VOID_ELEMENTS.has(tok.lowerName))) {
          out.push('\n<slot />');
        }
      }
    }

    return out.join('');
  }

  function parseControllerDescriptors(jsDeps) {
    var list = Array.isArray(jsDeps) ? jsDeps : [];
    var out = [];
    for (var i = 0; i < list.length; i += 1) {
      var rel = list[i];
      if (Object.prototype.hasOwnProperty.call(CONTROLLER_REGISTRY, rel)) {
        out.push(Object.assign({ path: rel }, CONTROLLER_REGISTRY[rel]));
      }
    }
    return out;
  }

  function buildProvenanceHeader(meta, format) {
    var m = meta || {};
    var id = m.id || 'component';
    var adr = m.adr || 'ADR-029';
    var manifest = m.manifestVersion || DEFAULT_MANIFEST_VERSION;
    var target = m.target || 'html';
    var line = '@videsign-provenance package="@vidoxlabs/videsign" id="' + id + '" adr="' + adr + '" manifest="' + manifest + '" target="' + target + '"';
    if (format === 'react') return '/** ' + line + ' */';
    if (format === 'line') return '// ' + line;
    return '<!-- ' + line + ' -->';
  }

  function formatPullCliCommand(id, target) {
    var mode = target === 'astro' || target === 'react' ? target : 'html';
    return 'npx videsign pull ' + String(id || 'component') + ' --target ' + mode;
  }

  function computeReactJsxDeltas(html) {
    var src = String(html || '');
    var deltas = [];
    var tokens = tokenizeHtml(src);
    var seenAttrs = {};
    var hasComment = false;
    var hasStyle = false;
    var hasUnclosedVoid = false;
    var hasTextBrace = false;

    for (var i = 0; i < tokens.length; i += 1) {
      var tok = tokens[i];
      if (tok.type === 'comment') hasComment = true;
      else if (tok.type === 'text' && /[{}]/.test(tok.raw)) hasTextBrace = true;
      else if (tok.type === 'open') {
        if (VOID_ELEMENTS.has(tok.lowerName) && !tok.selfClosing) hasUnclosedVoid = true;
        var attrs = parseAttributes(tok.attrBody);
        for (var a = 0; a < attrs.length; a += 1) {
          var lower = attrs[a].name.toLowerCase();
          if (lower === 'style') hasStyle = true;
          else if (lower === 'checked' && tok.lowerName === 'input') seenAttrs['checked -> defaultChecked'] = true;
          else if (lower.indexOf('data-') !== 0 && lower.indexOf('aria-') !== 0 && Object.prototype.hasOwnProperty.call(JSX_ATTR_MAP, lower)) {
            seenAttrs[lower + ' -> ' + JSX_ATTR_MAP[lower]] = true;
          }
        }
      }
    }

    if (hasComment) deltas.push('HTML comments -> {/* ... */}');
    if (hasTextBrace) deltas.push('Text node braces { } -> escaped JSX literals');
    if (hasStyle) deltas.push('Inline style="..." -> style={{ ... }}');
    Object.keys(seenAttrs).sort().forEach(function pushDelta(d) { deltas.push(d); });
    if (hasUnclosedVoid) deltas.push('Self-close void elements (<input />, <img />, <br />, <hr />)');
    return deltas;
  }

  function formatAstroComponent(opts) {
    var entry = opts.entry || {};
    var deps = opts.deps || {};
    var slots = opts.slots || {};
    var states = opts.states || {};
    var cssDeps = (deps.css || ['dist/tokens.css', 'dist/themes.css']).filter(function isCss(d) { return d.endsWith('.css'); });
    var jsDeps = deps.js || [];
    var controllers = parseControllerDescriptors(jsDeps);
    var withProvenance = opts.withProvenance !== false;
    var manifestVersion = opts.manifestVersion || DEFAULT_MANIFEST_VERSION;
    var provMeta = { id: entry.id, adr: entry.adr, manifestVersion: manifestVersion, target: 'astro' };
    var slotNote = 'Root: <' + (slots.rootTag || 'div') + '>' +
      (slots.landmarks && slots.landmarks.length ? (' · landmarks: ' + slots.landmarks.join(', ')) : '') +
      (slots.dataHooks && slots.dataHooks.length ? (' · hooks: ' + slots.dataHooks.join(', ')) : '');

    var frontmatter = ['---'];
    if (withProvenance) frontmatter.push(buildProvenanceHeader(provMeta, 'line'));
    cssDeps.forEach(function addCss(d) {
      frontmatter.push("import '@vidoxlabs/videsign/" + d + "';");
    });
    frontmatter.push('');
    frontmatter.push('/**');
    frontmatter.push(' * ' + (entry.title || componentNameFromId(entry.id)) + ' (' + (entry.adr || 'ADR-029') + ').');
    frontmatter.push(' * ' + slotNote);
    if (states.responsiveConstraints && states.responsiveConstraints.length) {
      frontmatter.push(' * Responsive breakpoints: ' + states.responsiveConstraints.join(', '));
    }
    frontmatter.push(' */');
    frontmatter.push('export interface Props {');
    frontmatter.push("  theme?: 'dark' | 'light' | 'high-contrast';");
    frontmatter.push("  palette?: 'violet' | 'wisteria' | 'xylia' | 'yarrow' | 'zinnia';");
    frontmatter.push("  motion?: 'full' | 'reduced' | 'paused';");
    frontmatter.push('  class?: string;');
    frontmatter.push('}');
    frontmatter.push('');
    frontmatter.push('const { theme, palette, motion } = Astro.props;');
    frontmatter.push('---');

    var body = convertHtmlToAstroMarkup(opts.rawHtml, { injectSlot: true, injectStateProps: true });
    var parts = [frontmatter.join('\n'), ''];
    if (withProvenance) parts.push(buildProvenanceHeader(provMeta, 'html'));
    parts.push(body);

    if (jsDeps.length > 0) {
      var scriptLines = ['', '<script>'];
      jsDeps.forEach(function addJs(d) {
        if (d.indexOf('dist/') === 0) {
          scriptLines.push("  import '@vidoxlabs/videsign/" + d + "';");
        } else {
          scriptLines.push("  // Fixture controller reference (bind real state in app): " + d);
        }
      });
      if (controllers.length > 0) {
        var cleanupKey = '__viCleanup_' + componentNameFromId(entry.id);
        scriptLines.push('  function mount(root) {');
        scriptLines.push('    const teardowns = [];');
        controllers.forEach(function addMount(ctrl) {
          scriptLines.push('    const api_' + ctrl.initFn + ' = globalThis.' + ctrl.globalName + ';');
          scriptLines.push('    if (api_' + ctrl.initFn + ' && typeof api_' + ctrl.initFn + '.' + ctrl.initFn + ' === "function") {');
          scriptLines.push('      const handle = api_' + ctrl.initFn + '.' + ctrl.initFn + '(root);');
          scriptLines.push('      if (handle && typeof handle.destroy === "function") teardowns.push(() => handle.destroy());');
          scriptLines.push('    }');
        });
        scriptLines.push('    return () => { while (teardowns.length) teardowns.pop()(); };');
        scriptLines.push('  }');
        scriptLines.push('  const runMount = () => {');
        scriptLines.push('    if (typeof window.' + cleanupKey + ' === "function") window.' + cleanupKey + '();');
        scriptLines.push('    window.' + cleanupKey + ' = mount(document);');
        scriptLines.push('  };');
        scriptLines.push("  document.addEventListener('astro:page-load', runMount);");
        scriptLines.push("  document.addEventListener('astro:before-swap', () => {");
        scriptLines.push('    if (typeof window.' + cleanupKey + ' === "function") window.' + cleanupKey + '();');
        scriptLines.push('    window.' + cleanupKey + ' = undefined;');
        scriptLines.push('  });');
        scriptLines.push('  runMount();');
      } else if (deps.initHook) {
        scriptLines.push('  // Lifecycle: ' + deps.initHook);
      }
      scriptLines.push('</script>');
      parts.push(scriptLines.join('\n'));
    }

    return parts.join('\n');
  }

  function formatReactComponent(opts) {
    var entry = opts.entry || {};
    var deps = opts.deps || {};
    var slots = opts.slots || {};
    var cssDeps = (deps.css || ['dist/tokens.css', 'dist/themes.css']).filter(function isCss(d) { return d.endsWith('.css'); });
    var jsDeps = deps.js || [];
    var controllers = parseControllerDescriptors(jsDeps);
    var distControllers = controllers.filter(function nonFixture(c) { return !c.fixture; });
    var hasLifecycle = distControllers.length > 0;
    var withProvenance = opts.withProvenance !== false;
    var manifestVersion = opts.manifestVersion || DEFAULT_MANIFEST_VERSION;
    var componentName = componentNameFromId(entry.id);
    var provMeta = { id: entry.id, adr: entry.adr, manifestVersion: manifestVersion, target: 'react' };

    var lines = [];
    if (withProvenance) lines.push(buildProvenanceHeader(provMeta, 'react'));
    lines.push(hasLifecycle
      ? "import React, { useEffect, useRef } from 'react';"
      : "import React from 'react';");
    cssDeps.forEach(function addCss(d) {
      lines.push("import '@vidoxlabs/videsign/" + d + "';");
    });
    jsDeps.forEach(function addJs(d) {
      if (d.indexOf('dist/') === 0) {
        lines.push("import '@vidoxlabs/videsign/" + d + "';");
      } else {
        lines.push('// Fixture controller reference (bind real state in React): ' + d);
      }
    });
    lines.push('');
    lines.push('export interface ' + componentName + 'Props {');
    lines.push("  theme?: 'dark' | 'light' | 'high-contrast';");
    lines.push("  palette?: 'violet' | 'wisteria' | 'xylia' | 'yarrow' | 'zinnia';");
    lines.push("  motion?: 'full' | 'reduced' | 'paused';");
    lines.push('  className?: string;');
    lines.push('  children?: React.ReactNode;');
    lines.push('}');
    lines.push('');
    lines.push('/**');
    lines.push(' * ' + (entry.title || componentName) + ' (' + (entry.adr || 'ADR-029') + ').');
    lines.push(' * Root slot: <' + (slots.rootTag || 'div') + '>');
    lines.push(' */');
    lines.push('export function ' + componentName + '({');
    lines.push('  theme,');
    lines.push('  palette,');
    lines.push('  motion,');
    lines.push('  children,');
    lines.push('}: ' + componentName + 'Props) {');

    if (hasLifecycle) {
      lines.push('  const rootRef = useRef<HTMLElement | null>(null);');
      lines.push('');
      lines.push('  useEffect(() => {');
      lines.push('    const root = rootRef.current;');
      lines.push('    if (!root) return undefined;');
      lines.push('    const teardowns: Array<() => void> = [];');
      lines.push('    const win = globalThis as Record<string, any>;');
      distControllers.forEach(function addCtrl(ctrl) {
        lines.push('    if (win.' + ctrl.globalName + ' && typeof win.' + ctrl.globalName + '.' + ctrl.initFn + " === 'function') {");
        lines.push('      const handle = win.' + ctrl.globalName + '.' + ctrl.initFn + '(root);');
        lines.push("      if (handle && typeof handle.destroy === 'function') teardowns.push(() => handle.destroy());");
        lines.push('    }');
      });
      lines.push('    return () => {');
      lines.push('      while (teardowns.length) teardowns.pop()?.();');
      lines.push('    };');
      lines.push('  }, []);');
      lines.push('');
    }

    var jsxBody = convertHtmlToJsxMarkup(opts.rawHtml, {
      attachRef: hasLifecycle,
      injectStateProps: true,
      injectChildren: true,
    });
    lines.push('  return (');
    jsxBody.split('\n').forEach(function indentLine(line) {
      lines.push('    ' + line);
    });
    lines.push('  );');
    lines.push('}');

    return lines.join('\n');
  }

  function formatTargetComponent(opts) {
    var options = opts || {};
    var target = options.target === 'astro' || options.target === 'react' ? options.target : 'html';
    var entry = options.entry || {};
    var withProvenance = options.withProvenance !== false;
    var manifestVersion = options.manifestVersion || DEFAULT_MANIFEST_VERSION;

    if (target === 'astro') return formatAstroComponent(options);
    if (target === 'react') return formatReactComponent(options);

    var raw = String(options.rawHtml || '').trim();
    if (!withProvenance) return raw;
    var header = buildProvenanceHeader({
      id: entry.id,
      adr: entry.adr,
      manifestVersion: manifestVersion,
      target: 'html',
    }, 'html');
    return header + '\n' + raw;
  }

  return {
    DEFAULT_MANIFEST_VERSION: DEFAULT_MANIFEST_VERSION,
    JSX_ATTR_MAP: JSX_ATTR_MAP,
    VOID_ELEMENTS: VOID_ELEMENTS,
    CONTROLLER_REGISTRY: CONTROLLER_REGISTRY,
    componentNameFromId: componentNameFromId,
    parseInlineStyleToJsx: parseInlineStyleToJsx,
    convertHtmlToJsxMarkup: convertHtmlToJsxMarkup,
    convertHtmlToAstroMarkup: convertHtmlToAstroMarkup,
    buildProvenanceHeader: buildProvenanceHeader,
    formatTargetComponent: formatTargetComponent,
    formatPullCliCommand: formatPullCliCommand,
    computeReactJsxDeltas: computeReactJsxDeltas,
    parseControllerDescriptors: parseControllerDescriptors,
  };
});
