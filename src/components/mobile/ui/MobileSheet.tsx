'use client';
import { Drawer } from 'vaul';

export function MobileSheet({
  open,
  onOpenChange,
  children,
  title,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} shouldScaleBackground>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 flex max-h-[92vh] flex-col apple-sheet outline-none">
          <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-white/20" />
          {title && <Drawer.Title className="px-6 pt-4 text-lg font-bold tracking-tight">{title}</Drawer.Title>}
          <div className="flex-1 overflow-y-auto px-4 pb-6 pt-3 scrollbar-none" style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}>
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

// Simple bottom sheet trigger without controlled open
export function MobileDrawer({ trigger, children, title }: { trigger: React.ReactNode; children: React.ReactNode; title?: string }) {
  return (
    <Drawer.Root shouldScaleBackground>
      <Drawer.Trigger asChild>{trigger}</Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 flex max-h-[92vh] flex-col apple-sheet outline-none">
          <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-white/20" />
          {title && <Drawer.Title className="px-6 pt-4 text-lg font-bold tracking-tight">{title}</Drawer.Title>}
          <div className="flex-1 overflow-y-auto px-4 pb-6 pt-3 scrollbar-none" style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}>
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
