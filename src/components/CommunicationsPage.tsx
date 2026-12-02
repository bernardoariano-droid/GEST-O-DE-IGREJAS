import React, { useState, useMemo } from 'react';
import { Megaphone, Pin, Pencil, Trash2, X, Plus } from 'lucide-react';
import { ChurchNotice } from '../types/church';
import { formatDateAO, generateId } from '../utils/formatters';

interface CommunicationsPageProps {
  notices: ChurchNotice[];
  canManage?: boolean;
  onAddNotice: (notice: ChurchNotice) => void;
  onUpdateNotice: (notice: ChurchNotice) => void;
  onDeleteNotice: (id: string) => void;
  openCreateTrigger: number;
}

const EMPTY_FORM: Omit<ChurchNotice, 'id'> = {
  date: new Date().toISOString().slice(0, 10),
  title: '',
  audience: 'Toda a Igreja',
  channel: 'Púlpito & Mural',
  author: '',
  content: '',
  pinned: false,
};

export const CommunicationsPage: React.FC<CommunicationsPageProps> = ({
  notices,
  canManage = true,
  onAddNotice,
  onUpdateNotice,
  onDeleteNotice,
  openCreateTrigger,
}) => {
  const [audienceFilter, setAudienceFilter] = useState<string>('Todos');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ChurchNotice | null>(null);
  const [form, setForm] = useState<Omit<ChurchNotice, 'id'>>(EMPTY_FORM);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  React.useEffect(() => {
    if (openCreateTrigger > 0 && canManage) {
      openCreate();
    }
  }, [openCreateTrigger, canManage]);

  const sorted = useMemo(() => {
    return [...notices]
      .filter((n) => (audienceFilter === 'Todos' ? true : n.audience === audienceFilter))
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        return b.date.localeCompare(a.date);
      });
  }, [notices, audienceFilter]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(n: ChurchNotice) {
    setEditing(n);
    const { id: _id, ...rest } = n;
    setForm(rest);
    setModalOpen(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const payload: ChurchNotice = {
      id: editing ? editing.id : generateId('COM'),
      ...form,
    };
    if (editing) onUpdateNotice(payload);
    else onAddNotice(payload);
    setModalOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {[
            'Todos',
            'Toda a Igreja',
            'Obreiros e Diaconia',
            'Classe de Baptismo',
            'Juventude',
            'Liderança',
          ].map((aud) => (
            <button
              key={aud}
              type="button"
              onClick={() => setAudienceFilter(aud)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                audienceFilter === aud
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {aud}
            </button>
          ))}
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1666F5] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0F54D6] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Publicar Comunicado
          </button>
        )}
      </div>

      <div className="space-y-4">
        {sorted.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500">
            Nenhum comunicado publicado para este filtro.
          </div>
        ) : (
          sorted.map((notice) => (
            <div
              key={notice.id}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    {notice.pinned && (
                      <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                        <Pin className="h-3 w-3" />
                        Fixado
                      </span>
                    )}
                    {notice.pinned && <span aria-hidden="true">·</span>}
                    <span className="font-medium text-[#1666F5]">{notice.audience}</span>
                    <span aria-hidden="true">·</span>
                    <span>{notice.channel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formatDateAO(notice.date)}</span>
                  </div>

                  <h3 className="font-display text-lg font-semibold text-slate-900">
                    {notice.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600">{notice.content}</p>
                  <p className="text-xs text-slate-400">Emitido por: {notice.author}</p>
                </div>

                {canManage && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onUpdateNotice({ ...notice, pinned: !notice.pinned })}
                      title={notice.pinned ? 'Desafixar' : 'Fixar no topo'}
                      className={`rounded-md border p-1.5 ${
                        notice.pinned
                          ? 'border-amber-200 bg-amber-50 text-amber-700'
                          : 'border-slate-200 text-slate-400 hover:text-slate-700'
                      }`}
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(notice)}
                      className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                      aria-label="Editar comunicado"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    {deleteConfirmId === notice.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteNotice(notice.id);
                          setDeleteConfirmId(null);
                        }}
                        className="rounded-md bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                      >
                        Confirmar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmId(notice.id)}
                        className="rounded-md border border-slate-200 p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                        aria-label="Apagar comunicado"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div className="flex items-center gap-2">
                <Megaphone className="h-5 w-5 text-[#1666F5]" />
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  {editing ? 'Editar Comunicado' : 'Novo Comunicado / Aviso'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4 p-6">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Título *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Data *</label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Destinatários
                  </label>
                  <select
                    value={form.audience}
                    onChange={(e) =>
                      setForm({ ...form, audience: e.target.value as ChurchNotice['audience'] })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    <option value="Toda a Igreja">Toda a Igreja</option>
                    <option value="Obreiros e Diaconia">Obreiros e Diaconia</option>
                    <option value="Classe de Baptismo">Classe de Baptismo</option>
                    <option value="Juventude">Juventude</option>
                    <option value="Liderança">Liderança</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Canal</label>
                  <select
                    value={form.channel}
                    onChange={(e) =>
                      setForm({ ...form, channel: e.target.value as ChurchNotice['channel'] })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  >
                    <option value="Púlpito & Mural">Púlpito & Mural</option>
                    <option value="WhatsApp / SMS">WhatsApp / SMS</option>
                    <option value="Circular Interna">Circular Interna</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Autor / Responsável *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.author}
                    onChange={(e) => setForm({ ...form, author: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Conteúdo do Comunicado *
                </label>
                <textarea
                  rows={4}
                  required
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1666F5] focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={Boolean(form.pinned)}
                  onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
                  className="rounded border-slate-300"
                />
                Fixar comunicado no topo do mural
              </label>

              <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1666F5] px-5 py-2 text-sm font-medium text-white hover:bg-[#0F54D6]"
                >
                  Publicar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
