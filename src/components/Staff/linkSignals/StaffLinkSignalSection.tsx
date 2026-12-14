import { useAppStore } from "@hooks/useStores";
import type { APILinkSignal, LinkSignalSubjectType } from "@mutualzz/types";
import { useQuery } from "@tanstack/react-query";
import { LinkSignalCard, linkSignalKey } from "./LinkSignalCard";

interface StaffLinkSignalSectionProps {
  subjectType: LinkSignalSubjectType;
  subjectId: string;
}

export const StaffLinkSignalSection = ({
  subjectType,
  subjectId,
}: StaffLinkSignalSectionProps) => {
  const app = useAppStore();

  const { data: signal } = useQuery({
    queryKey: linkSignalKey({ subjectType, subjectId }),
    queryFn: () =>
      app.rest.get<APILinkSignal | null>(
        `/staff/child-safety/link-signals/${subjectType}/${subjectId}`,
      ),
  });

  if (!signal || (!signal.flagged && signal.bareLinkCount === 0)) return null;

  return <LinkSignalCard signal={signal} />;
};
