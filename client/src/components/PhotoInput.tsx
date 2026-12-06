import { useRef, useState } from 'react';
import { Art } from './Art';
import { Icon } from './Icon';
import { useToast } from '../context/ToastContext';
import { compressImage, uploadImage } from '../lib/images';

type Status = 'idle' | 'preparing' | 'uploading' | 'error';

/**
 * Subir una foto real: elegir de la galería o la cámara (o arrastrarla en la
 * computadora). Muestra la vista previa al instante, el progreso y los errores.
 * Sin foto se usa la ilustración `fallback`.
 */
export function PhotoInput({
  value,
  onChange,
  fallback,
  label = 'foto',
  aspect = '4 / 3',
}: {
  value: string;
  onChange: (id: string) => void;
  fallback: string;
  label?: string;
  aspect?: string;
}) {
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const busy = status === 'preparing' || status === 'uploading';

  const handle = async (file?: File | null) => {
    if (!file || busy) return;
    setError('');
    setStatus('preparing');
    try {
      const data = await compressImage(file);
      setPreview(data);
      setStatus('uploading');
      const id = await uploadImage(data);
      onChange(id);
      setStatus('idle');
      setPreview('');
      toast(value ? 'Cambiaste la foto. Guarda para confirmar.' : 'Foto lista. Guarda para confirmar.');
    } catch (err: any) {
      setStatus('error');
      setPreview('');
      setError(err.message || 'No pudimos subir la foto. Inténtalo otra vez.');
    } finally {
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const remove = () => {
    const previous = value;
    onChange('');
    toast(`Quitaste la ${label}.`, { action: { label: 'Deshacer', fn: () => onChange(previous) } });
  };

  const shown = preview || value;

  return (
    <div className="photo-input">
      <button
        type="button"
        className={`photo-drop ${dragging ? 'is-drag' : ''} ${shown ? 'has-photo' : ''}`}
        style={{ aspectRatio: aspect }}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          handle(event.dataTransfer.files?.[0]);
        }}
        disabled={busy}
        aria-busy={busy}
        aria-label={shown ? `Cambiar ${label}` : `Subir ${label}`}
      >
        {shown ? (
          <Art photo={shown} kind={fallback} alt="" />
        ) : (
          <span className="photo-empty">
            <Icon name="camera" />
            <b>Subir {label}</b>
            <span>Desde tu galería o la cámara</span>
          </span>
        )}
        {busy ? (
          <span className="photo-busy" role="status">
            <span className="spinner" />
            {status === 'preparing' ? 'Preparando foto…' : 'Subiendo foto…'}
          </span>
        ) : shown ? (
          <span className="photo-btn">
            <Icon name="camera" />
            Cambiar
          </span>
        ) : null}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => handle(event.target.files?.[0])}
      />
      {error ? (
        <p className="hint err" role="alert">
          <Icon name="alert" />
          <span>{error}</span>
        </p>
      ) : null}
      {value && !busy ? (
        <button type="button" className="btn btn-g photo-remove" onClick={remove}>
          <Icon name="trash" />
          Quitar {label}
        </button>
      ) : !value && !busy ? (
        <p className="hint">
          <Icon name="info" />
          <span>Sin foto mostramos una ilustración. Una foto real ayuda a vender más.</span>
        </p>
      ) : null}
    </div>
  );
}
