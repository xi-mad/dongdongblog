import { Fragment, type FC, type PropsWithChildren } from 'react';
import { usePageData } from 'rspress/runtime';
import Theme, {
    getCustomMDXComponent as getRspressMDXComponent,
} from 'rspress/theme';
import Archives from './components/Archives';
import BottomTitle from './components/BottomTitle';
import Footer from './components/Footer';
import Main from './components/Main';
import Tags from './components/Tags';

const Layout = () => {
    const { page } = usePageData();
    const { frontmatter } = page;

    const commonProps = {
        bottom: <Footer />,
    };

    if (frontmatter.layout === 'main') {
        return (
            <Theme.Layout
                {...commonProps}
                beforeOutline={<Tags />}
                components={{ wrapper: Main }}
            />
        );
    }

    if (frontmatter.layout === 'archives') {
        return (
            <Theme.Layout {...commonProps} components={{ wrapper: Archives }} />
        );
    }

    return (
        <Theme.Layout
            {...commonProps}
            components={{
                wrapper: (({ children }: PropsWithChildren) => (
                    <div>{children}</div>
                )) as FC,
            }}
        />
    );
};

export default {
    ...Theme,
    Layout,
};

// biome-ignore lint/suspicious/noExplicitAny: Rspress exposes untyped custom components.
export const getCustomMDXComponent = (): any => {
    const CustomMDXComponent = getRspressMDXComponent();

    return {
        ...CustomMDXComponent,
        // biome-ignore lint/suspicious/noExplicitAny: Rspress component props are untyped.
        h1: (props: any) => {
            const { page } = usePageData();
            const { frontmatter } = page;
            return (
                <Fragment>
                    <CustomMDXComponent.h1 {...props} />
                    {frontmatter?.layout === 'article' && <BottomTitle />}
                </Fragment>
            );
        },
    };
};

export * from 'rspress/theme';
